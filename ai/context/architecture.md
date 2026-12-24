# Architecture

## High-Level Shape

`psy-manager` is split into a typed API and a React web app.

- The API exposes tRPC procedures under `/trpc`.
- Better Auth handles auth endpoints under `/api/auth/*`.
- Auth rate limits (`apps/api/src/lib/rate-limit.ts`, per IP, in memory): sign-in
  10/15 min, password reset 5/h, change password 10/15 min, change e-mail 5/h, and a
  general cap of 30/15 min on `/api/auth/*` that skips `GET /api/auth/get-session`
  (the SPA calls it on every navigation). A 429 answers JSON
  `{ code: "RATE_LIMITED", message }`, so the Better Auth client exposes the pt-BR
  message in `error.message`.
- The web app talks to tRPC through `@trpc/react-query`.
- Vite proxies `/trpc` and `/api/auth` to the API during local development.
- PostgreSQL stores business data, auth data, projections, and event-store data.

## API Layers

Main files:

- Entry point: `apps/api/src/index.ts` (env check, Sentry, `serve`, WebSocket upgrade)
- App factory: `apps/api/src/app.ts` (`createApp()` builds the Hono app; tests use it via `app.fetch`)
- Context: `apps/api/src/trpc/context.ts`
- tRPC helpers: `apps/api/src/trpc/index.ts`
- Root router: `apps/api/src/routes/router.ts`
- DB connection: `apps/api/src/db/index.ts`
- Schema: `apps/api/src/db/schema.ts`

Typical route pattern:

1. Define a tRPC procedure in `apps/api/src/routes/<module>.ts`.
2. Validate input with Zod.
3. Use `protectedProcedure` for authenticated operations.
4. Delegate business logic to a service or CQRS command/query.
5. Return plain objects that tRPC/SuperJSON can serialize.

Plain Hono routes in `app.ts` (outside tRPC) exist only where the answer is not
JSON:

- `GET /api/account/export`: "Exportar meus dados". Checks the Better Auth session
  and streams a `.zip` built by `services/account-export.service.ts` (fflate):
  `dados.json` (the `psychologistService.exportData` payload, with `arquivo`,
  `linkExterno` or `arquivoIndisponivel` on documents and clinical records),
  `LEIA-ME.txt`, and the PDFs under `arquivos/pacientes/<paciente>/documentos|prontuario/`
  and `arquivos/documentos-gerais/`. Legacy documents whose `content` is a PDF data
  URL become files too. A file missing from storage is listed in the LEIA-ME and does
  not fail the export. Files are read one at a time and the stream respects back
  pressure, so memory stays near one PDF (10 MB max). 10 exports per IP per hour.
- `/api/storage/local-upload|local-download/:token`: the local storage driver.

## Authentication And Authorization

- Better Auth uses Drizzle and the auth tables in `schema.ts`.
- `createContext` loads the current Better Auth session from request headers and,
  for a valid session, records an `acesso` row in `app_access_log` (at most one per
  session every 30 minutes). Login, failed login and logout are recorded by Better
  Auth hooks in `lib/auth.ts`. See "App Access Log" in `domain-model.md`.
- `protectedProcedure` rejects unauthenticated requests.
- Most business data should be scoped by `ctx.session.user.id`.
- Be careful with clinic actions and shared clinic data; do not expose or mutate
  records outside the logged-in user's allowed scope.

## CQRS And Event Sourcing

Patients and appointments use a CQRS/event-sourcing pattern.

- Shared primitives: `apps/api/src/lib/cqrs/index.ts`
- Event store table: `event_store`
- Patient command side: `apps/api/src/cqrs/patient/`
- Appointment command side: `apps/api/src/cqrs/appointment/`
- Query side reads projection tables directly.
- Projections subscribe to events once, in `initProjections()` called by `createApp()` (`apps/api/src/app.ts`).

For patient or appointment writes, prefer the existing command APIs instead of
writing directly to the projection tables. For reads, use the query side.

## Background Jobs

`apps/api/src/index.ts` starts `sessionReminderService.start()` after `serve`: a
`setInterval` of one minute inside the API process (no external scheduler, no
queue). Each cycle reserves one pooled connection and takes the session-level
`pg_try_advisory_lock(REMINDER_LOCK_KEY)` on it (no open transaction while SMTP
talks); if another process holds it, the cycle does nothing, so a second replica
would not double-send. The lock is released with `pg_advisory_unlock` at the end. `createApp()` does
not start it, so the integration tests drive `runCycle(now)` by hand. Follow-up
jobs (WhatsApp reminders, recurring instruments) should reuse this loop and lock
pattern.

`accessLogService.start()` (`apps/api/src/services/access-log.service.ts`) follows the
same pattern for the access log cleanup: runs once at boot and then every 24 h,
takes `pg_try_advisory_lock(ACCESS_LOG_CLEANUP_LOCK_KEY)` and deletes
`app_access_log` rows older than 6 months. Tests drive `runCleanup(now)` by hand.

## Service-Based Modules

These modules use a thinner service approach:

- Psychologist profile: `psychologist.service.ts`
- Clinics: `clinic.service.ts`
- Financial transactions: `financial.service.ts`
- Documents: `document.service.ts`
- Clinical records: `clinical-record.service.ts`
- Storage: `storage.service.ts`
- Google Calendar: `google-calendar.service.ts`

## File Storage

PDF storage supports two drivers:

- `local`: uses temporary in-memory upload/read tokens and files under
  `LOCAL_STORAGE_DIR` or `.storage`.
- `s3`: uses presigned PUT and GET URLs against an S3-compatible bucket
  (Cloudflare R2 in production, configured via `S3_*` env vars).

Only PDFs up to 10 MB are accepted by the storage service.

Upload flow:

1. Web calls `document.prepareUpload` or `clinicalRecord.prepareUpload`.
2. API returns `{ uploadUrl, method, headers, storageKey }`.
3. Web uploads the file with `uploadFileToTarget`.
4. Web creates or updates metadata with the returned `storageKey`.

## Web Architecture

Main files:

- Entry point: `apps/web/src/main.tsx`
- Router: `apps/web/src/router.tsx`
- tRPC client: `apps/web/src/lib/trpc.ts`
- Auth client: `apps/web/src/lib/auth-client.ts`
- Layout: `apps/web/src/components/layout/`
- Feature modules: `apps/web/src/features/`
- UI primitives: `apps/web/src/components/ui/`

The app uses:

- `RouterProvider` for navigation.
- `QueryClientProvider` and `trpc.Provider` for server state.
- `TooltipProvider` and `Toaster` globally.
- `AuthGuard` for protected routes.
- `PublicOnlyGuard` for `/login`.

### Teleconsulta

`features/consulta`: one `RTCPeerConnection` per call (psychologist ↔ patient). The
API only relays signaling (`/ws/signaling/:sessionId`: `join`, `offer`, `answer`,
`ice`); media goes P2P or through Cloudflare TURN. The psychologist (offerer) also
opens an `RTCDataChannel` ("consulta") that carries chat, whiteboard strokes and the
"sharing the screen" flag (`lib/call-protocol.ts` validates every message). Nothing on
that channel reaches the server or storage: chat and board live in memory and vanish
when the call ends (product decision: never saved to the record). Screen sharing
swaps the outgoing video track with `replaceTrack`, without renegotiating; only the
psychologist shares (decided 18/12/2026), and it asks
for a window or the whole screen (capped at 1080p/15 fps), refuses a browser tab
(`displaySurface === "browser"`) and shows a confidentiality notice first. The
patient only watches the board. Self-view corner, size and layout (spotlight or
side by side) are kept in `localStorage`. When the patient rejoins, the
psychologist rebuilds the `RTCPeerConnection` so the data channel comes back.
Cloudflare closes a WebSocket after ~100 s without traffic, so the client sends
`{type:"ping"}` every 25 s (the API ignores it). Losing the signaling socket does
not end a call whose `RTCPeerConnection` is alive (not `failed`/`closed`), and a
`peer_left` only ends it if the connection is not back to `connected` within
10 s. Hanging up is explicit: `bye` goes over the data channel and through the
API (Encerrar, leaving the screen, `pagehide` without bfcache). On a peer's bye
the psychologist goes back to "waiting" (the patient can rejoin) and the patient
to "ended", with camera, mic and socket closed: rejoining takes a click. The
psychologist's camera and mic stay on so the rebuild needs no new permission.
Screen sharing starts from our own chooser ("Uma janela" / "Tela inteira", passed as
`displaySurface`), keeps focus on the call where `CaptureController` exists, shows an
in-call preview of what the patient sees and, in Chrome/Edge desktop, a Document
Picture-in-Picture window (patient video + stop) rendered with a React portal. Each
side reports over the data channel how it shows the other's video (`{t:"view"}`:
box aspect and cover/contain); the receiver draws a frame on its own self-view
(`lib/framing.ts`) when that crop is relevant, and either side can switch its main
video between filling the screen and showing the whole image.
The patient link exists before the call (`videoSession.patientLink`): one
`video_session` per appointment, reused by `create`, so the link sent in advance is
the one used in the call. The token is an HMAC of the session and patient ids with the
encryption key, so the API can show the link again while the database keeps only its
hash. Swapping the patient, cancelling the appointment or removing the old encryption
key invalidates the link. It is valid until 48 h after the appointment's current date.
Encerrar closes it; starting the call again, or rescheduling to after the end, reopens
the same link (viewing it does not). The patient may join first and waits; TURN
credentials are fetched on join and again if the wait passes 1 h.
A valid `join` replaces a stale socket for that role. Not done yet: reconnecting
the signaling socket mid-call (the psychologist's `wsAuthToken` is single use).

## Current Route Map

- `/login`: auth page.
- `/`: redirects to `/agendamento`.
- `/agendamento`: calendar and Google Calendar sync.
- `/google-callback`: Google OAuth callback.
- `/pacientes`: patient list and CRUD.
- `/pacientes/:id`: patient details, overview, clinical timeline.
- `/clinicas`: clinic CRUD and linked psychologists.
- `/financeiro`: financial dashboard, transactions, CSV import, monthly CSV export.
- `/documentos`: document/model library.
- `/pagamentos`: coming soon.
- `/contratos`: redirects to `/documentos`.
- `/prontuarios`: redirects to `/documentos`.
- `/exames`: coming soon.
- `/buscar`: coming soon.
- `/configuracoes`: coming soon.

