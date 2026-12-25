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
- Cloudflare drops a proxied WebSocket after ~100 s idle (nginx allows 1 h on
  `/ws`). The video call client pings the signaling socket every 25 s; any other
  long-lived socket needs the same.
- The public origin `https://calendia.app.br` appears in four places that must
  change together: `BETTER_AUTH_URL`, `PUBLIC_URL`, `ALLOWED_ORIGINS` and
  `GOOGLE_REDIRECT_URI` in `PROD_ENV_FILE`; the Google OAuth client (JavaScript
  origin and `/google-callback` redirect); and the CORS policy of the R2
  documents bucket. Better Auth trusts only `BETTER_AUTH_URL`, so after a switch
  the old origin gets 403 on sign-in.
- Mailboxes: Cloudflare Email Routing forwards `contato@` and `privacidade@` to
  the maintainer and drops `noreply@`. It only receives; sending goes through
  Resend (below).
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
- E-mail: sent through Resend (free plan: 3,000/month, 100/day) over SMTP from
  `noreply@calendia.app.br`, region `sa-east-1`. Forgot-password and session
  reminders go out on their own. In-app feedback goes to `contato@calendia.app.br`
  with the screenshot attached and `Reply-To` set to whoever sent it; it is also kept
  in the `feedback` table, so an SMTP failure loses nothing. Limit: 10 per
  account per day, to protect the Resend quota. The mailbox copy is not removed with the
  account: delete feedback e-mails within 30 days, the deadline the privacy policy promises. The `SMTP_*` values are in `PROD_ENV_FILE`; the
  password is a Resend API key with sending access to the domain only. Delivery logs
  are in the Resend dashboard (Emails). Without `SMTP_HOST` the API only logs
  `[email] SMTP não configurado` and sends nothing.
- Backups: `scripts/backup-db.sh` (cron, 03:00) → `pg_dump | gzip [| age]` →
  separate R2 bucket (`db-backups/`, 90-day lifecycle rule). Document PDFs:
  `scripts/backup-files.sh` (cron, 03:30), see "Files Backup". Restore test: see
  "Backup Restore Test".

## E-mail Sending (Resend)

Active since 2026-12-18. Cloudflare Email Sending was ruled out: on Workers Free it
only sends to verified addresses in the account (`ai/tasks/task-envio-de-email.md`).

- `PROD_ENV_FILE`: `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`,
  `SMTP_USER=resend`, `SMTP_PASS=<Resend API key>`,
  `SMTP_FROM="Calendia <noreply@calendia.app.br>"`.
- DNS of `calendia.app.br`, all DNS only:
  - DKIM: `TXT` at `resend._domainkey`;
  - return path: `CNAME` `send` and `CNAME` `rsend` pointing at Resend (`*.rmta.net`),
    so the root SPF (Email Routing) stays untouched;
  - DMARC: `TXT` at `_dmarc`, `v=DMARC1; p=none; rua=mailto:contato@calendia.app.br`.
- In Resend: receiving, click tracking and open tracking off; TLS opportunistic.
- Check: request a password reset for your own account; the headers must show
  `spf=pass`, `dkim=pass` (`header.d=calendia.app.br`) and `dmarc=pass`. On the
  first test (2026-12-18) all three passed, but Outlook put the message in junk
  because the domain is new; reputation builds with regular sending.
- Follow-up: move DMARC to `quarantine` after a few weeks of clean reports.

## Backup Restore Test

A backup only counts once it has been restored. `scripts/restore-test.sh` (copied
to the VPS by every deploy) downloads the newest dump from the backup bucket,
restores it into a throwaway Postgres (`calendia-restore-test-db`, same image as
production, own Docker network, no published port) and checks:

1. the gzip is intact and the dump applies with `ON_ERROR_STOP`;
2. every production table exists in the restore; prints backup vs current counts
   and warns about tables empty in the backup but not in production;
3. the newest Drizzle migration matches production (a warning is expected only
   when a deploy with a migration ran after the backup);
4. the current `ENCRYPTION_KEY(S)` decrypts every encrypted column: runs
   `bun src/db/reencrypt.ts --dry-run` from the running API image against the
   restore. Any value that does not decrypt fails the test.
5. every `storage_key` of `document` and `clinical_record` in the restore exists
   in the files mirror (`files/` in the backup bucket). Prints "Arquivos no
   backup: X de Y" and lists up to 20 missing keys; any missing key is a warning
   (look for it in `files-deleted/`). Skipped when the `BACKUP_S3_*` variables
   are absent (only possible with `--file`).

Against production it only runs `SELECT`s. The dump stays in a `mktemp -d`
(mode 700) and is deleted on exit, together with the container and network. Success
appends a line to `~/restore-test.log`.

Procedure (monthly, and after any change to backups, Postgres or encryption keys):

1. `ssh` into the VPS, then `cd ~/psy-manager`.
2. `bash scripts/restore-test.sh`. If the backups are `.age`, copy the private key
   to the VPS only for the test and run
   `AGE_IDENTITY=<path> bash scripts/restore-test.sh`, then delete the key file.
3. Expect `Restauração ok.` Any `FALHOU:` line is an incident: the nightly
   backups are not restorable as they are.
4. `--keep` keeps the restored database for inspection and prints the commands to
   open and remove it. `--file <dump>` tests a specific local dump.

The disk needs room for one restored copy of the database. With today's volume the
whole run takes under a minute.

## Files Backup

The documents bucket (PDFs of `document` and `clinical_record`) has no versioning
and the app deletes for real (`storageService.deleteObject`), so
`scripts/backup-files.sh` keeps a daily copy in the backup bucket:

```
0 3 * * * bash $HOME/psy-manager/scripts/backup-db.sh >> $HOME/backup.log 2>&1
30 3 * * * bash $HOME/psy-manager/scripts/backup-files.sh >> $HOME/backup.log 2>&1
```

It runs `rclone sync docs:<S3_BUCKET> r2:<BACKUP_S3_BUCKET>/files --backup-dir
r2:<BACKUP_S3_BUCKET>/files-deleted/<UTC timestamp>`. Every object deleted or
overwritten in the documents bucket since the last run is moved to
`files-deleted/<timestamp>/<storage key>` instead of disappearing. It runs after
the DB dump, so the newest dump never points to files newer than the mirror.

Credentials (two R2 tokens, neither is the app's):

- `BACKUP_SOURCE_S3_ACCESS_KEY_ID/SECRET`: **Object Read only**, scoped to the
  documents bucket. Endpoint and bucket come from `S3_ENDPOINT`/`S3_BUCKET`.
- `BACKUP_S3_*`: the existing backup token (Object Read & Write, backup bucket
  only).

Neither reaches the API container (`docker-compose.prod.yml` passes only the
`S3_*` variables), so a leaked app token can delete documents but not the backup.
A compromised VPS still reaches both tokens; see the accepted risk below.

Lifecycle rules on the backup bucket (R2 rules accept a prefix filter):

| Prefix | Expires after | Why |
|---|---|---|
| `db-backups/` | 90 days | dump retention |
| `files-deleted/` | 85 days | the privacy policy promises backups of a deleted account are gone within 90 days; the move happens at the next successful run and R2 may take about a day to delete an expired object, so 85 leaves a few days of margin |
| `files/` | never | it is the live mirror; deleted files leave it on the next run |

There must be **no** bucket-wide rule, or the mirror itself would expire.

The 90-day promise depends on the script succeeding: while it fails, files of a
deleted account stay in `files/`, which never expires. Check `~/backup.log`
weekly (and during the monthly restore test); a failure must be fixed within
about 4 days.

Mass-deletion guard: before syncing, the script compares both listings and
aborts (exit 1, `ABORTADO` in the log, nothing moved) when more than
max(20, 10% of the mirror) files would leave `files/`. A wiped or emptied
documents bucket (leaked app token, wrong bucket name) therefore never drags the
mirror into `files-deleted/` and its expiry clock. If the deletion was
legitimate (e.g. a large account deleted), run it once by hand with
`BACKUP_FILES_ALLOW_MASS_DELETE=1 bash scripts/backup-files.sh`.

Restore one file (on the VPS, `cd ~/psy-manager`, `set -a && source .env.prod
&& set +a`). Writing into the documents bucket needs the app token, because the
backup's source token is read-only:

```bash
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare \
  RCLONE_CONFIG_R2_ENDPOINT="$BACKUP_S3_ENDPOINT" \
  RCLONE_CONFIG_R2_ACCESS_KEY_ID="$BACKUP_S3_ACCESS_KEY_ID" \
  RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$BACKUP_S3_SECRET_ACCESS_KEY" \
  RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
export RCLONE_CONFIG_APP_TYPE=s3 RCLONE_CONFIG_APP_PROVIDER=Cloudflare \
  RCLONE_CONFIG_APP_ENDPOINT="$S3_ENDPOINT" \
  RCLONE_CONFIG_APP_ACCESS_KEY_ID="$S3_ACCESS_KEY_ID" \
  RCLONE_CONFIG_APP_SECRET_ACCESS_KEY="$S3_SECRET_ACCESS_KEY" \
  RCLONE_CONFIG_APP_NO_CHECK_BUCKET=true
KEY=documents/<psychologistId>/<file>
rclone lsf -R --files-only "r2:$BACKUP_S3_BUCKET/files-deleted/" | grep -F "$KEY"
rclone copyto "r2:$BACKUP_S3_BUCKET/files-deleted/<timestamp>/$KEY" "app:$S3_BUCKET/$KEY"
```

A file still in the mirror (deleted after the last run, or overwritten) comes
from `files/$KEY` instead. Pick the newest timestamp before the incident. The
key must still match a row in the database for the app to show it.

Restore the whole bucket (bucket lost or wiped): same remotes, then
`rclone copy "r2:$BACKUP_S3_BUCKET/files" "app:$S3_BUCKET"`, then copy back from
`files-deleted/<timestamp>/` whatever the incident deleted after the last run.
**Disable the 03:30 cron first**: the guard stops a sync against an empty
source, but not one against a partially restored bucket below the threshold. Then run `bash scripts/restore-test.sh` to check every `storage_key` has
its file.

Cost: R2 bills storage (10 GB-month free) and operations (1M Class A and 10M
Class B per month free). The mirror roughly doubles the PDF volume; the daily run
lists both sides (`--fast-list`, one Class A call per 1000 objects) and only
transfers what changed. Volume when this went live (2026-12-22): 15 objects,
5.2 MiB in `files/`, far inside the free tier. Measure again with `rclone size
r2:$BACKUP_S3_BUCKET/files` on the VPS.

Validated in production on 2026-12-22: first run mirrored the bucket, a PDF
uploaded and then deleted in the app moved to `files-deleted/<timestamp>/` on the
next run, and `restore-test.sh` reported "Arquivos no backup: 11 de 11".

Accepted risk (decided 2026-12-21): both copies live in the same Cloudflare
account. A compromised or closed account, or a compromised VPS (it holds the
backup token with write access), takes both. A second copy outside Cloudflare
(another provider, or a local disk encrypted with `age`) is deferred until the
volume or the user base justifies it.

The mirror keeps the PDFs as uploaded (no `age`), like the source bucket.

## Secret Rotation

Policy (decided 2026-12-22): secrets are rotated only when a leak is suspected,
by hand. There is no periodic rotation. The emergency playbook is the inventory
table in `ai/tasks/task-key-rotation.md`: where each secret lives and the order
to replace it without downtime. For most secrets that means creating a new one,
pasting it into `PROD_ENV_FILE`, deploying, then revoking the old one.
`ENCRYPTION_KEY` is the exception: replacing it directly loses every encrypted
value, so it has its own procedure below.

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
   clinical record and a document to confirm they read. Patient video links made
   with the old key stop working here: send the new one from the appointment.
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
