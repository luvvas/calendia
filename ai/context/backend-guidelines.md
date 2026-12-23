# Backend Guidelines

## tRPC Procedure Pattern

Use the existing API style:

1. Add or edit a route file in `apps/api/src/routes/`.
2. Use `protectedProcedure` for authenticated data.
3. Validate inputs with Zod.
4. Delegate business logic to a service or CQRS command/query.
5. Scope reads/writes by `ctx.session.user.id`.
6. Return small plain objects or selected DB rows.

Root router: `apps/api/src/routes/router.ts`

## When To Use CQRS

Patients and appointments currently use CQRS/event sourcing. For these domains:

- Writes should go through command handlers in `apps/api/src/cqrs/...`.
- Reads should go through query handlers.
- Avoid direct projection table writes unless you are editing the projection
  subscriber itself.
- Update aggregate, command, event, and projection code together when adding
  fields or behavior.
- A command that changes several aggregates at once commits them with
  `cqrsEventStore.saveMany` (one transaction, then publish), so it is all or nothing.

## When To Use Services

Use services for modules that already follow the service pattern:

- `psychologist.service.ts`
- `clinic.service.ts`
- `financial.service.ts`
- `document.service.ts`
- `clinical-record.service.ts`
- `storage.service.ts`
- `google-calendar.service.ts`

Routers should stay thin. Services should own database operations and business
rules.

## What A List Returns

- A list sends only what the screen shows. Clinical record text and document content never
  go in a list: `listSummaries` sends `hasFile`, and the content comes from `getById` or
  `getDownloadUrl`. The full `list` of those services is for the account export only.
- The home screen reads `home.summary` (counts and the first items of each panel), never the
  full lists.
- `appointment.list` takes a period. What needs a whole series asks for it by name
  (`seriesMembers`, `endingSeries`), because the screen only has the visible month.

## Database And Migrations

- Schema lives in `apps/api/src/db/schema.ts`.
- Drizzle config lives in `apps/api/drizzle.config.ts`.
- Generated SQL migrations live in `apps/api/drizzle/`.
- Use root scripts for migration work:
  - `bun run db:generate`
  - `bun run db:migrate`
  - `bun run db:push`

For schema changes, update the TypeScript schema and generate a migration.

## Storage Rules

- Storage supports local development and S3 production.
- `storage.service.ts` validates PDF type and maximum size.
- Do not bypass `createUploadTarget` or `createReadUrl` for document access.
- Avoid exposing raw storage keys to users except as internal metadata.

## Google Calendar

Google Calendar support lives in:

- `apps/api/src/routes/appointment.ts`
- `apps/api/src/services/google-calendar.service.ts`
- `apps/web/src/pages/google-callback.tsx`
- `apps/web/src/features/agendamento/page.tsx`

The sync reads the primary calendar over a per-psychologist window
(`user.googleSyncDaysBack`/`googleSyncDaysAhead`, default 30/90, set in
"Período da sincronização" in the agenda's Google menu, `google-sync-period-dialog.tsx`) and never imports on its own guess. Each series (`recurringEventId`, or the
event id for single events) gets one decision in `google_event_link`: a patient
(imports every occurrence, now and in later syncs) or `patientId: null`
(ignored, never shown again). Undecided series come back as `pending` for the
review sheet; the name match is only a suggestion. All-day and cancelled events
are skipped. Times are converted with `localTime` (`America/Sao_Paulo`), never
with the server's timezone (production containers run in UTC). Google tokens in
`account` are encrypted with `encryptField`; `decryptField` still reads old
plaintext rows.

A new encrypted column must also be added to `REENCRYPT_TARGETS` in
`src/lib/reencrypt.ts`, or `db:reencrypt` leaves it on the old key and that key
can never be removed. `db:reencrypt` is the one sanctioned exception to "patient
and appointment writes go through CQRS commands": it rewrites the ciphertext
envelope of projections and `event_store` in place (same plaintext, ids and
versions), which is storage maintenance, not a domain change.

## Error Handling

- Use `TRPCError` when the client should receive a specific tRPC error code.
- User-facing error messages come from the catalogs through `t()` (`ai/context/i18n.md`);
  Portuguese is the reference.
- Avoid leaking internal details or secrets in client-facing messages.

## Security Notes

- Everything sent to Sentry goes through `lib/scrub-event.ts` (same file in `apps/web`, a test
  keeps both equal): it removes query strings, tokens in paths, database values,
  e-mails, IPs and element labels. A new route with a secret in the path must be added to `SECRET_PATH`.
- Never read or paste real `.env` values in prompts or docs.
- Keep tenant boundaries clear: default to filtering by logged-in psychologist.
- Be extra careful around clinical records, document downloads, and clinic
  membership operations.

