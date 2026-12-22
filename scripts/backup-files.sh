#!/bin/bash
set -euo pipefail
export LC_ALL=C

PROJECT_DIR="${PROJECT_DIR:-$HOME/psy-manager}"
ENV_FILE="${ENV_FILE:-$PROJECT_DIR/.env.prod}"
set -a && source "$ENV_FILE" && set +a

: "${S3_ENDPOINT:?S3_ENDPOINT not set}"
: "${S3_BUCKET:?S3_BUCKET not set}"
: "${BACKUP_SOURCE_S3_ACCESS_KEY_ID:?BACKUP_SOURCE_S3_ACCESS_KEY_ID not set}"
: "${BACKUP_SOURCE_S3_SECRET_ACCESS_KEY:?BACKUP_SOURCE_S3_SECRET_ACCESS_KEY not set}"
: "${BACKUP_S3_ENDPOINT:?BACKUP_S3_ENDPOINT not set}"
: "${BACKUP_S3_BUCKET:?BACKUP_S3_BUCKET not set}"
: "${BACKUP_S3_ACCESS_KEY_ID:?BACKUP_S3_ACCESS_KEY_ID not set}"
: "${BACKUP_S3_SECRET_ACCESS_KEY:?BACKUP_S3_SECRET_ACCESS_KEY not set}"

export RCLONE_CONFIG_DOCS_TYPE=s3
export RCLONE_CONFIG_DOCS_PROVIDER=Cloudflare
export RCLONE_CONFIG_DOCS_ENDPOINT="$S3_ENDPOINT"
export RCLONE_CONFIG_DOCS_ACCESS_KEY_ID="$BACKUP_SOURCE_S3_ACCESS_KEY_ID"
export RCLONE_CONFIG_DOCS_SECRET_ACCESS_KEY="$BACKUP_SOURCE_S3_SECRET_ACCESS_KEY"
export RCLONE_CONFIG_DOCS_NO_CHECK_BUCKET=true

export RCLONE_CONFIG_R2_TYPE=s3
export RCLONE_CONFIG_R2_PROVIDER=Cloudflare
export RCLONE_CONFIG_R2_ENDPOINT="$BACKUP_S3_ENDPOINT"
export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$BACKUP_S3_ACCESS_KEY_ID"
export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$BACKUP_S3_SECRET_ACCESS_KEY"
export RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
WORK_DIR=$(mktemp -d)
trap 'rm -rf "$WORK_DIR"' EXIT

rclone lsf -R --files-only --fast-list "docs:${S3_BUCKET}" | sort -u > "$WORK_DIR/source"
rclone lsf -R --files-only --fast-list "r2:${BACKUP_S3_BUCKET}/files" | sort -u > "$WORK_DIR/mirror"
MIRROR_COUNT=$(wc -l < "$WORK_DIR/mirror")
TO_MOVE=$(comm -13 "$WORK_DIR/source" "$WORK_DIR/mirror" | wc -l)
LIMIT=$(( MIRROR_COUNT / 10 > 20 ? MIRROR_COUNT / 10 : 20 ))
if (( TO_MOVE > LIMIT )) && [[ "${BACKUP_FILES_ALLOW_MASS_DELETE:-}" != 1 ]]; then
    echo "$(date -u +%FT%TZ) backup-files ABORTADO: $TO_MOVE de $MIRROR_COUNT arquivos sumiram da origem (limite $LIMIT)." >&2
    echo "Se a exclusão foi legítima, rode com BACKUP_FILES_ALLOW_MASS_DELETE=1." >&2
    exit 1
fi

rclone sync "docs:${S3_BUCKET}" "r2:${BACKUP_S3_BUCKET}/files" \
    --backup-dir "r2:${BACKUP_S3_BUCKET}/files-deleted/${STAMP}" \
    --fast-list --stats 0 --stats-one-line --stats-log-level NOTICE

echo "$(date -u +%FT%TZ) backup-files ok: $TO_MOVE arquivo(s) em files-deleted/${STAMP}"
