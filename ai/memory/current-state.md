# Current State

Updated 2026-12-17. Only what the code and `git log` do not tell: known gaps,
behaviors that look wrong but are pinned on purpose, and things verified as correct
that should not be "fixed". Snapshot facts (migration count, test counts, versions)
live in the repo itself.

## Release Process

The **commit history is the source of truth** for release notes; there is no
hand-maintained changelog. `CONTRIBUTING.md` has the format and release steps,
`.githooks/commit-msg` validates (each clone runs `git config core.hooksPath .githooks`
once), `scripts/release-notes.sh` generates notes, `.github/workflows/release.yml`
publishes on `v*` tags. The `v1.0.0` release body lists features that no longer exist
(Redis cache, Electron app): historical noise.

## Feature Flags

`pagamentos` is merged in `master` but ships **off**: it only appears for an account
with a row in `feature_flag_override` (`flag_key = 'pagamentos'`, `psychologist_id`,
`enabled = true`), or after `feature_flag.enabled`/`rollout_percent` is raised.
Decision order: override → `enabled` → stable 0–99 bucket of `key:userId` below
`rollout_percent`.

## Pinned "Lacuna Conhecida" Behaviors

Current behavior, questionable, pinned by integration tests. Changing them is product
work, not a "fix" to slip in:

- A non-numeric `patient.valorSessao` passes validation; the event is stored, the
  projection insert fails, the EventBus swallows it and the API answers success.
  The patient never shows up. Same family: `financial.amount` non-numeric is a 500.
- Deleting a patient cascades appointments in the read model, but their aggregates
  stay alive in the event store.
- A removed clinic member's room sessions stay visible (without patient data) to
  the remaining members and keep blocking the room.
- Room names can repeat in the API; only the web checks duplicates.
- A clinical record accepts an `appointmentId` of another patient of the same
  psychologist.
- `videoSession.end` and `financial.update/delete` on someone else's row answer
  success/null instead of NOT_FOUND (nothing is changed).

Not covered yet (needs concurrency tests that are hard to make deterministic):

- The clinical-record lock is check-then-write (UPDATE/DELETE don't filter by
  `status`); FK cascades from patient/account deletion also remove finalized records.
- No unique index on `psychologist_clinic (clinic_id, psychologist_id)`; concurrent
  invites can duplicate.

## Security

Audit findings from September and November 2026 (issues #35–#41, `fix/audit-2026-11`
F1–F7) are all merged. Re-run the `security-audit` or `cloudflare-security-audit`
skill before trusting this as complete.

Verified as correct, do not "fix": every tRPC procedure requires a session except
`videoSession.validateToken`; CQRS aggregates enforce ownership; patient, document,
clinical-record, financial and clinic reads are scoped by `psychologistId`;
clinic-shared appointments strip patient PII.

Missing (product work, not bugs): two-factor auth, an access log for clinical records.

Access log (Marco Civil art. 15): `app_access_log` records login, failed login,
logout and one `acesso` per session every 30 minutes, kept 6 months even after account
deletion (see `domain-model.md`). **Source port is not recorded yet (`porta` is null).**
Checked 2026-12-17 in the Cloudflare docs: the headers Cloudflare adds to origin
requests (`developers.cloudflare.com/fundamentals/reference/http-headers/`) carry the
client IP (`CF-Connecting-IP`, `X-Forwarded-For`) but no source port, and the Tunnel
does not add one. The field `cf.edge.client_port` is listed among the fields usable
in a Request Header Transform Rule dynamic value
(`developers.cloudflare.com/rules/transform/request-header-modification/reference/fields-functions/`),
but it has no page in the fields reference, so its meaning was not confirmed there.
To turn it on: create a Transform Rule (Modify Request Header, "Set dynamic") for
the API hostname that sets e.g. `x-client-port` to `cf.edge.client_port`, check on
the origin that the value changes per connection, then set
`ACCESS_LOG_PORT_HEADER=x-client-port` in `.env.prod`. Do not set the variable before
the rule exists: without the rule the client could send that header itself. The rule
overwrites any value the client sends. The API reads it only when the variable is
set, and keeps only integers 1–65535.

`ENCRYPTION_KEY` rotation: key ring (`ENCRYPTION_KEYS`) and `db:reencrypt` exist; the
script writes projections and `event_store` directly on purpose (see
`backend-guidelines.md`). Do not "fix" it into CQRS commands. Procedure in
`deployment.md` ("Secret Rotation"); never rotated in production yet. Secrets are
rotated only on a suspected leak, by hand (decided 2026-12-22). Do not add periodic
rotation or rotation-date tracking.

## Known Gaps And Watchpoints

- `better-auth` is pinned to `~1.6.30`. Do not move to 1.7.x casually: it requires an
  `Account.issuer` column the schema does not have, plus a Drizzle schema regeneration.
- The API image's `bun install` rewrites the lockfile at build time, because the deps
  stage does not copy `apps/web/package.json`. The image's dependency tree is not
  guaranteed to match what CI tested.
- The documents page calls `document.list` with an empty filter; verify intended
  generic-vs-patient filtering before changing document library behavior.
- E-mail is delivered in production since 2026-12-18 through Resend over SMTP
  (`ai/context/deployment.md`, "E-mail Sending (Resend)"). Forgot-password and the
  session reminders (in-process scheduler, see `ai/context/architecture.md`) go out
  on their own. Appointments that still had `reminderEnabled = true` from the old
  WhatsApp era now get an e-mail too. The domain is new, so Outlook may file the
  messages as junk for the first weeks; the forgot-password screen tells the user
  to check spam.
- The source code has no comments by design and ESLint is at 0 problems.
