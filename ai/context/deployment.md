# Deployment Context

## Local Development

Local development uses:

- Vite dev server for the web app.
- Hono/tRPC API on port `3001`.
- Docker Compose Postgres on port `5432`.

Useful commands:

```bash
bun run docker:db
bun run dev
```

## Production Shape

> Production left AWS in November 2026 (PR #45; runbook in the maintainer's local notes,
> outside git). Nothing runs on AWS anymore.
>
> Domain: `calendia.app.br` since December 2026 (registro.br, nameservers on
> Cloudflare). The old `lucasmachado.cloud` no longer routes anything to the VPS;
> it is the maintainer's personal domain now.

- One VPS (Hostinger KVM 1, São Paulo, Ubuntu 24.04) running Docker Compose:
  `db` (`postgres:17-alpine`), `api` and `web` (nginx serving the Vite build and
  proxying `/api`, `/trpc`, `/ws` to the API).
- **No inbound ports.** `cloudflared` runs as a host systemd service (not in
  Compose, so SSH survives a broken Docker). The tunnel is managed in the
  Cloudflare dashboard (tunnel `psy-manager`, Published application routes):
  `calendia.app.br` and `www.calendia.app.br` → `http://localhost:8080` (the only
  published port, bound to 127.0.0.1) and `ssh.calendia.app.br` →
  `ssh://localhost:22`, the latter behind a Cloudflare Access application.
- Deploy reaches the VPS through `ssh.calendia.app.br` (`VPS_SSH_HOST`) with an
  Access service token (`CF_ACCESS_CLIENT_ID`/`CF_ACCESS_CLIENT_SECRET`).
  `VPS_SSH_KNOWN_HOSTS` holds the host key under that exact name, so renaming
  the SSH hostname means updating both secrets. A maintainer machine needs
  `ProxyCommand cloudflared access ssh --hostname %h` for that host in
  `~/.ssh/config`; a plain `ssh` hangs because port 22 is not reachable.
- SPA and API share one origin, which keeps the session cookie `SameSite=Lax`.
  The web build leaves `VITE_API_URL` empty on purpose.
- Cloudflare in front (zone `calendia.app.br`, Free plan): Always Use HTTPS, HSTS
  (1 month, includeSubDomains, no preload), minimum TLS 1.2, the free managed
  WAF ruleset, Bot Fight Mode, one rate-limit rule on `/api/auth/sign-in`, a
  cache rule that bypasses `/api`, `/trpc`, `/ws`, and a 301 redirect rule
  `www` → apex that keeps path and query string.
- The public origin `https://calendia.app.br` appears in four places that must
  change together: `BETTER_AUTH_URL`, `PUBLIC_URL`, `ALLOWED_ORIGINS` and
  `GOOGLE_REDIRECT_URI` in `PROD_ENV_FILE`; the Google OAuth client (JavaScript
  origin and `/google-callback` redirect); and the CORS policy of the R2
  documents bucket. Better Auth trusts only `BETTER_AUTH_URL`, so after a switch
  the old origin gets 403 on sign-in.
- Mailboxes: Cloudflare Email Routing forwards `contato@` and `privacidade@` to
  the maintainer and drops `noreply@`. It only receives; sending is the SMTP
  section below.
- Client IP comes from `cf-connecting-ip` (trusted because the origin is only
  reachable through the Tunnel).
- Access log (`app_access_log`, Marco Civil art. 15): the source port needs a
  Transform Rule that copies `cf.edge.client_port` into a request header plus
  `ACCESS_LOG_PORT_HEADER` in `PROD_ENV_FILE`; not set up yet, so `porta` is null
  (steps in `ai/memory/current-state.md`). Reading the log is SQL on the VPS only;
  the API cleans rows older than 6 months once a day.
- Documents: Cloudflare R2 through the S3 SDK (`S3_*` env vars, token scoped to
  one bucket).
- TURN: Cloudflare Realtime TURN, short-lived credentials generated per call in
  `apps/api/src/routes/video-session.ts`.
- Secrets: one GitHub environment secret, `PROD_ENV_FILE` (template:
  `.env.prod.example`), written to `~/psy-manager/.env.prod` (mode 600) on each
  deploy.
- Sign-up is invite-only in production (`BETA_INVITE_ONLY`, default `true` in
  `docker-compose.prod.yml`). Invite with
  `docker compose -f docker-compose.prod.yml exec api bun src/db/beta-invite.ts add <email>`.
- E-mail: forgot-password and session reminders need the `SMTP_*` variables in
  `PROD_ENV_FILE`. **SMTP is not configured in production yet**, so neither is sent
  today. Without `SMTP_HOST` the forgot-password flow only logs
  `[email] SMTP não configurado` (the user still sees the success message), and the
  reminder scheduler logs `[lembrete] SMTP não configurado` once at startup and
  `[email] SMTP não configurado. Lembrete do agendamento <id> ...` once per
  appointment, never marks `reminderSentAt` and keeps retrying until the session
  starts. See "Activating e-mail in production" below.
- Backups: `scripts/backup-db.sh` (cron, 03:00) → `pg_dump | gzip [| age]` →
  separate R2 bucket with a 90-day lifecycle rule.

## Activating E-mail In Production

Pending: the domain exists (`calendia.app.br`), the SMTP provider is not chosen
yet. The zone already has Email Routing records: 3 MX, an SPF `TXT`
(`v=spf1 include:_spf.mx.cloudflare.net ~all`) and a DKIM `TXT`
(`cf2024-1._domainkey`). A sending provider must be added to that same SPF record,
never a second one.

1. Pick an SMTP provider with no new paid service (the task's constraint: a free
   tier or a mailbox the project already has).
2. Fill in `PROD_ENV_FILE` (template `.env.prod.example`): `SMTP_HOST`,
   `SMTP_PORT`, `SMTP_SECURE` (`true` only for implicit TLS, usually port 465),
   `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` (`"Calendia <noreply@calendia.app.br>"`).
   `docker-compose.prod.yml` already passes them to the API; the next deploy picks
   them up.
3. In the Cloudflare DNS of `calendia.app.br`:
   - SPF: add the provider's `include:` to the existing record, keeping
     `include:_spf.mx.cloudflare.net`.
   - DKIM: the `TXT`/`CNAME` selector records the provider generates.
   - DMARC: a `TXT` at `_dmarc.calendia.app.br`, starting with `p=none` and an `rua=`
     mailbox to read reports, then moving to `quarantine`/`reject`.
   - DNS only (grey cloud) on those records; they are not proxied.
4. Check: request a password reset for your own account and turn a reminder on for a
   test patient with your own e-mail; look at the API logs
   (`docker compose -f docker-compose.prod.yml logs api`) and at the headers of the
   received message (SPF/DKIM/DMARC `pass`).

Until then the scheduler runs harmlessly: it only reads due appointments and logs.

## Secret Rotation

The runbook for every secret is still pending (phase 1 of
`ai/tasks/task-key-rotation.md`, to be validated against the VPS). Only
`ENCRYPTION_KEY` is covered so far.

### `ENCRYPTION_KEY` (key ring + `db:reencrypt`)

`apps/api/src/lib/encryption.ts` reads `ENCRYPTION_KEYS` (comma-separated,
newest first) or, when it is empty, the single `ENCRYPTION_KEY`. Setting both is
a boot error (`env-check.ts`), so an old key can never be silently shadowed.
`encrypt()` always uses the first key; `decrypt()` tries each key in order (the
AES-GCM tag rejects a wrong key). The ciphertext format did not change (`v1:`,
no key id).

`bun run db:reencrypt` (`apps/api/src/db/reencrypt.ts`, logic in
`src/lib/reencrypt.ts`) rewrites every encrypted value that is not on the first
key. What it covers — every column the app encrypts, not only patient and
appointment, because any value left on the old key blocks its removal:

- `patient` (all PII columns), `appointment.notes`;
- `event_store.data.__enc` (the whole event payload is one ciphertext);
- `user.cpf`, `document.title/content`, `clinical_record.title/text_content`,
  `financial_transaction.description`, `account.access_token/refresh_token`.

**Projection and events are both rewritten.** Aggregates are rehydrated by
decrypting every past event on each command (`cqrsEventStore.getEvents`), so
events left on the old key would make that key permanent: removing it would
break every patient/appointment command. The rewrite only replaces the
`__enc` envelope (same plaintext JSON, same id, version, type, metadata and
`created_at`), so the events still record the same facts and replay gives the
same state. It is a storage-level operation, not a domain write, which is why it
bypasses the CQRS commands; projections are re-encrypted in place, not rebuilt
by replay.

Safety: one transaction that takes `SHARE ROW EXCLUSIVE` locks on those tables
(`lock_timeout` 10s), counts rows and values per
key, aborts without writing if any value that looks encrypted decrypts with no
key, rewrites, verifies each new ciphertext round-trips on key 1, recounts
(same rows, same encrypted/plaintext counts, all on key 1) and only then
commits. Any problem rolls everything back. It is idempotent (values already on
key 1 are skipped). `--dry-run` runs the same scan in a read-only transaction.
Values that do not look encrypted (legacy plaintext) are counted and left
alone (only `v1:` values, or legacy 3-part values with a 12-byte IV and 16-byte
tag, count as ciphertext). Output never prints values, only table, column, row
id and an 8-hex `sha256` fingerprint of each key, so the operator can confirm
key 1 is the new one.

While the transaction runs, writes to those tables wait, and enough waiting
writes can exhaust the API's connection pool (postgres-js default 10) and stall
reads too. Run it outside office hours; with today's volume it takes seconds.

Procedure (never swap the key in one step):

1. Generate the new key: `openssl rand -base64 32`. Keep it, and later the old
   one, in the personal vault — never in the repo or CI logs.
2. In `PROD_ENV_FILE`, **replace** the `ENCRYPTION_KEY=` line with
   `ENCRYPTION_KEYS=<new>,<old>` and deploy. From now on new writes use the new
   key and both decrypt.
3. Backup: `bash ~/psy-manager/scripts/backup-db.sh` and confirm the object in R2.
4. On the VPS:
   `docker compose -f docker-compose.prod.yml exec api bun src/db/reencrypt.ts --dry-run`
   — expect zero failures and the counts on key 2. Check that the printed
   fingerprint of key 1 matches the new key:
   `printf %s '<new>' | base64 -d | sha256sum | cut -c1-8`. If it shows the old
   one, the order is wrong: stop and fix `ENCRYPTION_KEYS`.
5. Outside office hours, the same command without `--dry-run`. Expect "Conferência ok" and everything on key 1.
6. Run `--dry-run` again: "Valores a regravar: 0".
7. In `PROD_ENV_FILE`, set `ENCRYPTION_KEYS=<new>` (or go back to
   `ENCRYPTION_KEY=<new>`), deploy, and open a patient, an appointment, a
   clinical record and a document to confirm they read.
8. Keep the old key in the vault for 90 days: backups taken before step 5 (R2
   lifecycle) only restore with it.

Before the first production run, rehearse on a restored dump locally:
`ENCRYPTION_KEY= ENCRYPTION_KEYS=<new>,<old> DATABASE_URL=<local> bun run db:reencrypt --dry-run`,
then without the flag, then `--dry-run` with only `<new>`. The empty
`ENCRYPTION_KEY=` matters locally: the script loads the root `.env`, and dotenv
does not override a variable that is already set, even to empty.

## GitHub Actions

### `.github/workflows/ci.yml` (quality gate)

Trigger: every pull request into `master`, and `workflow_call` from
`deploy.yml` (so the same checks run again on `master` before a deploy). On PRs,
a new push cancels the previous run. Bun is pinned (`BUN_VERSION`); bump it here,
in `deploy.yml` and in `dependabot-lockfile.yml` together.

Jobs run in parallel:

- `static`: ESLint (web), `tsc -b` (web), `build:api` (API `tsc`), e2e typecheck.
- `test`: unit tests of api and web with `--coverage` (report only, no
  threshold yet), then the API integration suite (Postgres as a service).
- `e2e`: Postgres as a service, Playwright Chromium, `bun run test:e2e`. The
  browser lives in an `actions/cache` keyed by the Playwright version; on a hit
  only the apt deps are installed (`playwright install-deps`). Uploads the report
  and traces when it fails.
- `guard` (PRs only): `scripts/ci-guard.sh` fails when the PR deletes a test file
  or adds `.skip(`/`.only(`/`.todo(`/`.fixme(` to a test file (only added lines
  count, so the existing conditional skip in `teleconsulta.spec.ts` is fine). The
  PR label `allow-skip` downgrades a new skip to a warning. It also labels the PR
  `caminho-protegido` when it touches CI, Docker, scripts, hooks, manifests, the
  lockfile, migrations, `auth.ts` or the Playwright config: those PRs get a
  manual review instead of auto-merge.
- `supply-chain`: `bun audit --audit-level=critical` (blocking, minus the IDs in
  `.bun-audit-ignore`), a non-blocking `high` report, and
  `actions/dependency-review-action` on PRs (fails on new `high`+ advisories).
  `.bun-audit-ignore` holds advisories that only reach dev tooling (`concurrently`
  → `shell-quote`, `shadcn` CLI → `proxy-addr`), never the production images.
- `gate`: needs all of the above, fails unless each one is `success` or
  `skipped`. **This is the only required status check** on `master`, so jobs can
  be added or renamed without touching the ruleset.

Not in the gate yet: Prettier (formatting the whole repo is its own PR) and
mutation testing (Stryker has no `bun test` runner; a weekly report-only run is
the plan).

### Branch protection (GitHub settings, not in the repo)

Ruleset on `master`: require a pull request, require the `gate` status check
with the branch up to date, block force pushes and deletions. "Allow auto-merge"
is on; `gh pr merge --auto --merge` merges when `gate` is green. PRs labeled
`caminho-protegido` are reviewed and merged by hand.

Known gap: `dependabot-lockfile.yml` pushes the regenerated `bun.lock` with
`GITHUB_TOKEN`, and pushes made with that token do not start workflows, so the
`gate` does not run on that last commit. Close and reopen the PR (or push an
empty commit) to trigger it.

### `.github/workflows/deploy.yml`

Trigger: push to `master` (excluding `docs/**`, `**.md`, `ai/**`) or manual
dispatch. Serialized by a `deploy-production` concurrency group.

Jobs:

- `ci`: calls `ci.yml` (all the gates above; `guard` and dependency review are
  skipped outside PRs).
- `build-api-image`: build `docker/Dockerfile.api` (target `production`), scan
  with Trivy, push to GHCR, output the immutable digest.
- `build-web-image`: build the SPA (with Sentry secrets), package `dist/` +
  `docker/nginx.conf` into `docker/Dockerfile.web` from a dedicated build
  context (the root `.dockerignore` excludes `dist/` and `docker/`), scan, push,
  output the digest.
- `deploy` (environment `production`, needs `ci` and both images): SSH through Cloudflare Access with a
  service token (`cloudflared access ssh` as ProxyCommand), upload the compose
  file, scripts and `.env.prod`, log the VPS in to GHCR with the job's
  `GITHUB_TOKEN` over stdin, run `scripts/deploy.sh <api-digest> <web-digest>`,
  then log out. `deploy.sh` pulls, restarts, migrates and smoke-tests
  `/api/health` from inside the `web` container.

The VPS keeps no git checkout.

### `.github/workflows/release.yml`

Trigger: push of a `v*` tag.

Runs `scripts/release-notes.sh` over the range since the previous tag and
publishes a GitHub Release with the generated notes. **Tags do not deploy** —
deployment is driven solely by pushes to `master`.

## Docker

Local compose:

- `docker-compose.yml` starts Postgres.

Production compose:

- `docker-compose.prod.yml` runs Postgres, the API image (`${API_IMAGE}`) and
  the web image (`${WEB_IMAGE}`). It never builds from source.

Dockerfiles:

- `docker/Dockerfile.api` — built by CI, scanned, pushed to GHCR.
- `docker/Dockerfile.web` — nginx + prebuilt `dist/`; built by CI from its own
  context.

### Migrations

`apps/api/src/db/migrate.ts` applies migrations with **drizzle-orm's** migrator,
not the `drizzle-kit` CLI. Both track state in `drizzle.__drizzle_migrations`, so
they are interchangeable — this was verified against a real database. The reason
for the switch: `drizzle-kit` is a devDependency, and needing it at runtime
forced the production image to ship the whole build toolchain.

`bun run db:migrate` now runs that script everywhere — locally and in the
container. `drizzle-kit` is still used for `db:generate`, `db:push` and
`db:studio`, which are development-only.

The production image prunes `drizzle-kit`, `tsx`, `typescript` and the `esbuild`
packages after install. `bun install --production` does not do this: it drops
root devDependencies but not those of workspace members.

### `.dockerignore` is a security boundary

The production stage does `COPY . .`, so anything not excluded lands in the
image published to GHCR. `.ssh/`, `*.pem`, `*.key`, `.env*`, `.csv/`, `docs/` and
`ai/` are excluded for that reason, not merely to save space. Before adding a
new top-level directory holding anything sensitive, add it to `.dockerignore`.

## Related Docs

- `CONTRIBUTING.md` — commit convention, versioning, and the release process.
