# Domain Model

## User / Psychologist

Table: `user`

Represents an authenticated psychologist. Important fields:

- `id`
- `name`
- `email`
- `emailVerified`
- `image`
- `phone`
- `crp`
- `city`
- `reminderDefaultEnabled`, `reminderDefaultMinutesBefore` (default 1440): the
  reminder values a new appointment starts with in the form (Expediente tab)
- `createdAt`
- `updatedAt`

The UI exposes profile editing through the sidebar profile sheet.

Changing the login e-mail (Perfil tab, "Alterar"): Better Auth `user.changeEmail`
plus `emailVerification.sendVerificationEmail`, used only for this flow.

- `/change-email` requires `currentPassword`: a `hooks.before` in `lib/auth.ts`
  checks it against the credential account and answers `INVALID_PASSWORD`. It is
  rate limited to 5 requests per IP per hour.
- The link goes to the **new** address and expires in 1 hour; the e-mail only
  changes when it is opened (`/api/auth/verify-email`, which also sets
  `emailVerified = true` and redirects to `/email-alterado`, with `?error=` on
  failure). Opening it logged out signs that browser in; opening it logged in to
  another account fails with `INVALID_USER`. After the change the old token finds
  no user, so the link works once.
- The current address gets a notice at request time (`hooks.after`), so a stolen
  session cannot move the account silently.
- An address already used by another account answers `EMAIL_IN_USE`, checked only
  after the password: finding out whether an e-mail has an account needs a session,
  the account password and stays under the 5-per-hour limit, so the clear message is
  worth it (a maintainer test waited for a link that was never sent).
- `/send-verification-email` is in `disabledPaths`: there is no sign-up
  verification, so nothing else may trigger that e-mail.
- Every other place reads `user.email` live (clinic invites, appointment owner),
  so nothing else needs updating.

## Patient

Table: `patient`

Patient records are owned by `psychologistId`. Core fields:

- `nome`
- `email`
- `telefone`
- `dataNascimento`
- `cidade`
- `cpf`
- `valorSessao`
- `modeloCobranca`

Extended registration fields include:

- Identity: `nomeSocial`, `rg`, `profissao`
- Address/emergency: `endereco`, `cep`, `uf`, `contatoEmergencia`
- Legal guardian: `respLegalNome`, `respLegalParentesco`, `respLegalCpf`,
  `respLegalTelefone`, `respLegalEmail`
- Contract/source: `servicoContratadoTipo`, `dataInicioAcompanhamento`,
  `formaPagamento`, `formaPagamentoDetalhe`, `responsavelFinanceiroTipo`,
  `responsavelFinanceiroDetalhe`, `origemContato`, `origemContatoDetalhe`

Deleting a patient also deletes the PDFs of their documents and records from storage, once
the patient row is gone. Patient writes go through CQRS commands. Reads use patient projection queries.

## Appointment

Table: `appointment`

Appointments belong to a psychologist and patient. Important fields:

- `psychologistId`
- `patientId`
- `date`
- `startTime`
- `endTime`
- `status`
- `sessionType`
- `type`
- `isRecurring`
- `seriesId`
- `notes`
- `googleEventId`
- `reminderEnabled`, `reminderMinutesBefore` (max 7 days), `reminderSentAt`

Session reminder (e-mail): the in-process scheduler
(`apps/api/src/services/session-reminder.service.ts`) sends one e-mail per
appointment when `reminderEnabled`, `reminderSentAt` is null, the status is not
`cancelled` or `missed`, and now is between `start - reminderMinutesBefore` and the start
(start = São Paulo day of `date` + `startTime`). The e-mail carries only the
psychologist's name, date, time, modality and the video link; never notes or
clinical data. The link of an online session is its `meetingUrl` or, when empty, the
patient's Calendia call link (`videoSessionService.link`, the same one she sees in the form). `reminderSentAt` is written only by the `APPOINTMENT_REMINDER_SENT`
event, after the SMTP server accepted the message. Before sending, the scheduler
re-checks the aggregate (not cancelled, still enabled, not already sent, same slot and patient),
so a stale projection or a just-moved session never gets a duplicate or wrong-time
e-mail. Rescheduling to another day, start time or patient raises `APPOINTMENT_RESCHEDULED` with `resetReminder: true`, which clears
`reminderSentAt` so the new time gets its own reminder. Patients without e-mail are
skipped.

Weekly series: `appointment.create` with `repeat` (`count` 1–52 or `until`) creates
one appointment per week, all with the same `seriesId` and `isRecurring = true`
(`skipDates` drops days, as São Paulo keys; `seriesId` in the input extends an owned
series). `update`/`delete` take `scope: "only" | "following"`; `following` acts on the
session and every later one of the series (`appointment-series.service.ts`): the
others get the same day shift and the new time, patient, type, channel, room, link
and reminder, and keep their own status and notes. Conflicts with sessions being
moved are ignored. "Later" means calendar order (date on or after this session).
Every multi-session write (`scheduleSeries`, `rescheduleSeries`, `cancelMany`) saves all
events in one transaction (`cqrsEventStore.saveMany`) before publishing them. `isRecurring` without `seriesId` comes from the Google import.

Backend statuses: `pending`, `confirmed`, `cancelled`, `completed`, `missed` (no-show).
The frontend maps them to `pendente`, `confirmado`, `cancelado`, `concluido` and `faltou`.
Once a session has started, its card asks how it went; `appointment.setStatus`
(`APPOINTMENT_STATUS_CHANGED`) saves the answer without touching the other fields.
`billable` says whether the session should be charged: always for `completed`, and for
`missed` only when the psychologist chooses so on the card. The form never makes a missed
session billable, but editing one keeps the choice. Missed sessions get no reminder and
cannot be moved, not even with the series; bringing back a cancelled one with `setStatus` checks the room again.

Appointment list queries include appointments from psychologists who share a
clinic with the logged-in psychologist.

## Google Event Link

`google_event_link` stores one decision per psychologist and Google series
(`googleKey` = `recurringEventId` or event id): `patientId` set means import
every occurrence for that patient; `patientId` null means ignored. Deleting the
patient deletes the link (the series goes back to review); disconnecting Google
deletes all links. Imported appointments keep `googleEventId`.

## Clinic

Tables:

- `clinic`
- `psychologist_clinic`

Clinics are created by one psychologist and can have multiple linked
psychologists. The web app supports:

- Create/update/delete clinics.
- Link psychologist by email.
- Unlink psychologist.
- Display linked professionals.

## Financial Transaction

Table: `financial_transaction`

Transactions are scoped to `psychologistId`. Fields include:

- `type`: `income` or `expense`
- `description`
- `amount`
- `date`
- `category`
- `patientId`
- `status`: defaults to `paid`

The financial module supports listing by date range, CRUD, stats/charts, and CSV
bulk import.

## Document

Table: `document`

Documents can be generic library items or linked to a patient. Fields include:

- `title`
- `content`
- `storageKey`
- `fileName`
- `mimeType`
- `fileSize`
- `type`
- `category`
- `isTemplate`
- `patientId`

Documents support PDF upload through the shared storage service.
Replacing the PDF of a document deletes the previous file from storage,
unless another document or record uses it or the new file never arrived.

## Clinical Record

Table: `clinical_record`

Clinical records are patient-specific and owned by `psychologistId`. Fields
include:

- `patientId`
- `appointmentId`
- `title`
- `category`
- `textContent`
- `fileUrl`
- `storageKey`
- `fileName`
- `mimeType`
- `fileSize`
- `dateOfService` (asked in the form; records created before 2026-12-24 have the registration day)
- `status`: `draft` or `finalized`
- `lockedAt`
- `parentRecordId`

Business rule:

- The psychologist writes the note in the app (`textContent`, up to 100,000 characters); the PDF
  is optional. The form requires one of the two and suggests a title when it is left blank.
- Drafts can be edited and deleted. Replacing or removing the PDF, or deleting the draft, deletes
  the file from storage unless another record or document uses it.
- If storage fails while a PDF is removed or a draft is deleted, nothing changes and the user is told.
- A record without text and without file cannot be finalized. One whose title or text no longer
  decrypts (`isUnreadable`) cannot be edited or finalized, so its ciphertext is never overwritten.
- Finalized clinical records cannot be updated or deleted. `update`, `finalize` and `delete` lock
  the row, so an edit cannot land after the signature.
- Finalizing sets `status` to `finalized` and `lockedAt` to the current time.

## Charge And Payment (billing)

Tables `charge` and `payment` (migration `0023`), behind the `pagamentos` flag (on for everyone since `0031`).

- A charge is created when an appointment becomes `billable` and the patient has
  `valorSessao > 0`: one charge per appointment (unique `appointment_id`),
  amount = `valorSessao`. Due date: `sessao_avulsa` → session day; `mensal` →
  day 10 of the next month (America/Sao_Paulo).
- Leaving `billable` or deleting the appointment removes the charge only while
  it is `open`; paid charges stay (FK `appointment_id` set null).
- `valorSessao` null means "not informed"; 0 means free. Billable sessions without a charge
  (price null, or informed later) are listed by `billing.uncharged` at the top of "A receber".
  Both actions take the ids of the sessions she picked: `chargeSessions` can save the price on
  the patient and creates the charges; `waiveSessions` creates them as `waived`, so they leave
  the list. A session that stops being `billable` loses its open or waived charge.
- The home screen shows the amount to receive from sessions and from pending transactions
  separately; the sessions amount is the same as in "A receber".
- Status `open | paid | waived`; "overdue" is derived from `due_date`.
- A payment quits one or more open charges of the same patient and creates the
  matching paid income in `financial_transaction` (description encrypted).
- `user.pix_key` feeds the static Pix copy-and-paste generated in the web.
- Receipt data on `user` (migration `0024`): `cpf` (encrypted, digits only), `address_zip`,
  `address_street`, `address_number`, `address_complement`, `address_district`, `state`
  (+ existing `city`, `crp`). The Receita Saúde receipt requires the professional's CPF and
  council number; the address is printed on the in-app receipt.

## Forms Sent To The Patient

Tables `form` and `form_request` (migration `0034`), behind the `formularios` flag (off by
default; turning it off for an account also disables its public links).

- `form.questions` (jsonb) has four types: `texto`, `escala` (0 to 10), `sim_nao`, `escolha`.
  Schema and answer validation: `apps/api/src/lib/form-questions.ts`. Forms are archived,
  never deleted.
- `form_request` is one send to one patient. `snapshot` holds the title and questions at that
  moment, so editing the form never changes it. Only the hash of the link token is stored.
- The link lasts 7 days and accepts one answer. "New link" keeps the row, replaces the token
  and restarts the 7 days; not possible after the answer.
- `answers` is health data: encrypted JSON (`{questionId: value}`), included in
  `db:reencrypt` and in the account export, deleted with the patient or the account. It is not
  part of the clinical record, the record issue or the clinical access log until the
  psychologists decide where it belongs.
- `publicForm.open` / `publicForm.answer` are public, answer in fixed Portuguese and allow 60
  calls per IP every 10 minutes, counted per call (`lib/call-limiter.ts`), batch included. Requests
  that carry the token stay out of the nginx access log (`docker/nginx.conf`).

## Feature Flags

Tables `feature_flag` (`key`, `enabled`, `rollout_percent`) and
`feature_flag_override` (per psychologist). Flags turn features on without a
deploy; release flags are removed from the code once on for everyone.

| Flag | Controls | State |
|---|---|---|
| `pagamentos` | "A receber" tab in Financeiro, Financeiro tab of the patient, charges on the home screen | on for everyone since `0031`; can still be turned off per account |
| `formularios` | Formulários menu and tab of the patient, and the public links already sent | off; turned on per account |

A screen whose flag is not on for everyone shows the "Experimental" badge (`isExperimental` in
`AppHeader`). Remove the badge when the flag goes to everyone, and update this table.

## Beta Invites

Table `beta_invite` (`email` lowercased, `created_at`). With `BETA_INVITE_ONLY=true`
(production default in `docker-compose.prod.yml`), the Better Auth
`databaseHooks.user.create.before` hook in `apps/api/src/lib/auth.ts` refuses sign-up
for e-mails not on the list (403, code `BETA_INVITE_REQUIRED`, message in pt-BR shown
by the register form). Existing accounts are not affected. Dev, tests and e2e leave
it off.

## App Access Log (Marco Civil)

Table `app_access_log`, insert-only: `id`, `user_id` (text, nullable, **no FK**),
`event` (`login`, `logout`, `login_falhou`, `acesso`), `email` (only for
`login_falhou`: the e-mail typed, trimmed and lowercased), `ip` (full, from
`cf-connecting-ip`, then `x-forwarded-for`, via `clientIp` in `lib/rate-limit.ts`),
`porta` (source port, null unless `ACCESS_LOG_PORT_HEADER` is set), `user_agent`
(cut at 512 chars), `created_at`. It is the provider's legal access record (Marco
Civil art. 5º, VIII, and art. 15), not the clinical-record read log planned in
`task-log-de-acesso-prontuario.md`.

- `login`: Better Auth `databaseHooks.session.create.after` (sign-in and sign-up,
  which also opens a session). Changing the password with "Sair dos outros
  dispositivos" (`revokeOtherSessions`) deletes every session and opens a new one for
  the current browser, so it also writes a `login` row.
- `logout`: `databaseHooks.session.delete.after` when the endpoint path is
  `/sign-out` (expired-session cleanup and account deletion do not count).
- `login_falhou`: `hooks.after` on `/sign-in/email` when the endpoint returned an
  `APIError` (wrong password, unknown e-mail, invalid body). Never the password.
  Requests cut by the sign-in rate limiter (429) never reach Better Auth and are not
  recorded.
- `acesso`: `createContext` (tRPC) records at most one row per session id every 30
  minutes (`AccessThrottle`, in memory; a login marks its session so the first
  request after it does not repeat). An API restart can add one extra row per active
  session; that is acceptable.
- Writes go through `accessLogService.record`, which swallows and logs any error:
  the record never breaks login, logout or a request.
- Never stores the password, the session token, patient or clinical data.
- Account deletion keeps the rows (no cascade); the daily cleanup in
  `access-log.service.ts` deletes rows older than 6 months
  (`ACCESS_LOG_RETENTION_MONTHS`), counted from `created_at`.
- No tRPC procedure or route reads it, and `exportData` does not include it. Access
  is only for whoever operates the server (SQL on the VPS), and disclosure only by
  court order (art. 15, §3º).

## Clinical Access Log

Table `clinical_access_log`, insert-only: `psychologist_id`, `patient_id` (both cascade),
`resource_type` (`prontuario`, `documento`), `resource_id` (**no FK**, so the row outlives
a deleted draft or document), `action` (`abriu`, `emitiu`, `emissao_falhou`),
`requester`, `requested_on`, `period_from`, `period_to` (only for issues), `created_at`. It is shown to the
psychologist on the patient page ("Registro de acessos"); do not confuse it with
`app_access_log`, which no procedure reads.

- Written by `clinicalAccessLogService.recordOpen`, called from `getById` and
  `getDownloadUrl` of clinical records and documents. Viewing and downloading are the same
  action: the file reaches the browser either way. Listings and documents without a patient
  are not recorded.
- One row per login session, patient and item every 30 minutes (`AccessThrottle`, in
  memory), because a screen makes both calls. Returning to a tab left open refetches the
  file (its URL lasts 10 minutes), so it counts as a new opening; the screen says so.
- A write failure is logged on the server and never blocks the read.
- Not an event-store aggregate: a read changes no state, and concurrent reads would dispute
  the aggregate version.
- Stores no title or clinical content; titles are joined at read time, only while the
  item still belongs to that patient.
- "Exportar meus dados" reads every item and is **not** recorded here; the screen says so.

## Clinical Record Issue

`POST /api/patients/:id/record-issue` (`record-issue.service.ts`) streams a ZIP with
`capa-e-indice.pdf` (`lib/record-cover.ts`, pdfkit) and the original PDFs, for the patient,
the legal guardian or a court order.

- Goes in: finalized records and non-template documents of the patient, optionally limited
  to a period (São Paulo day). Stays out: drafts and `teste_psicologico` (CFP Resolution
  01/2009, art. 2º, V), plus items the psychologist unticks as test material (records signed
  before the category existed cannot be recategorized). The cover says so, only for the
  period issued.
- The issue is written to `clinical_access_log` **before** the file is sent. Unlike an
  opening, a failure to write it blocks the issue. If the download breaks or is cancelled,
  an `emissao_falhou` row is added.
- A file missing from storage is flagged on the cover instead of failing the ZIP.
- The cover is always Portuguese. It embeds DejaVu Sans; characters without a glyph
  (emoji) print as `[?]` and the cover says so.
- `lib/zip-stream.ts` is shared with "Exportar meus dados".

## Event Store

Table: `event_store`

Stores domain events for CQRS aggregates:

- `aggregateId`
- `aggregateType`
- `type`
- `version`
- `data`
- `metadata`
- `createdAt`

The event store enforces optimistic concurrency by checking expected aggregate
version before appending events.

