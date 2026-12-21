#!/bin/bash
set -euo pipefail

usage() {
    cat <<'EOF'
Teste de restauração do backup do banco (roteiro em ai/context/deployment.md).

Uso:
  bash scripts/restore-test.sh                  baixa o backup mais recente do R2
  bash scripts/restore-test.sh --file <dump>    usa um dump local (.sql.gz ou .sql.gz.age)
  bash scripts/restore-test.sh --keep           mantém o banco restaurado para inspeção

Restaura num Postgres descartável (container calendia-restore-test-db, sem porta
publicada) e confere: o dump aplica sem erro, as tabelas e contagens batem com
produção, a última migração é a mesma, a ENCRYPTION_KEY atual decripta os dados e
os arquivos citados no banco existem no backup de arquivos (files/).
Em produção só faz leituras.

Variáveis opcionais:
  PROJECT_DIR        padrão: $HOME/psy-manager
  ENV_FILE           padrão: $PROJECT_DIR/.env.prod
  PROD_DB_CONTAINER  padrão: psy-manager-db
  API_CONTAINER      padrão: psy-manager-api (de onde vem a imagem usada na checagem)
  API_IMAGE          sobrepõe a imagem da API
  AGE_IDENTITY       chave privada age, obrigatória se o backup for .age
EOF
}

DUMP_FILE=""
KEEP=false
while [[ $# -gt 0 ]]; do
    case "$1" in
        --file) DUMP_FILE="${2:?--file precisa de um caminho}"; shift 2 ;;
        --keep) KEEP=true; shift ;;
        -h|--help) usage; exit 0 ;;
        *) usage >&2; exit 1 ;;
    esac
done

PROJECT_DIR="${PROJECT_DIR:-$HOME/psy-manager}"
ENV_FILE="${ENV_FILE:-$PROJECT_DIR/.env.prod}"
PROD_DB_CONTAINER="${PROD_DB_CONTAINER:-psy-manager-db}"
API_CONTAINER="${API_CONTAINER:-psy-manager-api}"
TEST_DB=calendia-restore-test-db
TEST_NET=calendia-restore-test

set -a && source "$ENV_FILE" && set +a
PGUSER_NAME="${POSTGRES_USER:-postgres}"
PGDB_NAME="${POSTGRES_DB:-psy_manager}"

step() { echo; echo "==> $*"; }
fail() { echo "FALHOU: $*" >&2; exit 1; }

WORK_DIR=$(mktemp -d)
chmod 700 "$WORK_DIR"

cleanup() {
    rm -rf "$WORK_DIR"
    [[ "${CREATED_TEST_DB:-}" == true ]] || return 0
    if [[ "$KEEP" == true ]]; then
        echo
        echo "Banco restaurado mantido. Para inspecionar:"
        echo "  docker exec -it $TEST_DB psql -U $PGUSER_NAME -d $PGDB_NAME"
        echo "Para remover:"
        echo "  docker rm -f $TEST_DB && docker network rm $TEST_NET"
        return
    fi
    docker rm -f "$TEST_DB" >/dev/null 2>&1 || true
    docker network rm "$TEST_NET" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker inspect "$PROD_DB_CONTAINER" >/dev/null 2>&1 || fail "container $PROD_DB_CONTAINER não encontrado"
if docker inspect "$TEST_DB" >/dev/null 2>&1; then
    fail "$TEST_DB já existe (sobra de um --keep?). Remova com: docker rm -f $TEST_DB && docker network rm $TEST_NET"
fi

if [[ -z "${API_IMAGE:-}" ]]; then
    API_IMAGE=$(docker inspect --format '{{.Config.Image}}' "$API_CONTAINER" 2>/dev/null) \
        || fail "não achei o container $API_CONTAINER; defina API_IMAGE"
fi

backup_remote_configured() {
    [[ -n "${BACKUP_S3_ENDPOINT:-}" && -n "${BACKUP_S3_BUCKET:-}" \
        && -n "${BACKUP_S3_ACCESS_KEY_ID:-}" && -n "${BACKUP_S3_SECRET_ACCESS_KEY:-}" ]]
}

if backup_remote_configured; then
    export RCLONE_CONFIG_R2_TYPE=s3
    export RCLONE_CONFIG_R2_PROVIDER=Cloudflare
    export RCLONE_CONFIG_R2_ENDPOINT="$BACKUP_S3_ENDPOINT"
    export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$BACKUP_S3_ACCESS_KEY_ID"
    export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$BACKUP_S3_SECRET_ACCESS_KEY"
    export RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
fi

if [[ -z "$DUMP_FILE" ]]; then
    backup_remote_configured || fail "variáveis BACKUP_S3_* incompletas em $ENV_FILE"

    step "Procurando o backup mais recente em r2:${BACKUP_S3_BUCKET}/db-backups/"
    LATEST=$(rclone lsf "r2:${BACKUP_S3_BUCKET}/db-backups/" | grep -E '^psy_manager-.*\.sql\.gz(\.age)?$' | sort | tail -n 1)
    [[ -n "$LATEST" ]] || fail "nenhum backup encontrado no bucket"
    echo "Backup: $LATEST"
    DUMP_FILE="$WORK_DIR/$LATEST"
    rclone copyto "r2:${BACKUP_S3_BUCKET}/db-backups/${LATEST}" "$DUMP_FILE"
fi

[[ -s "$DUMP_FILE" ]] || fail "dump vazio ou inexistente: $DUMP_FILE"
echo "Tamanho: $(du -h "$DUMP_FILE" | cut -f1)"

SQL_GZ="$DUMP_FILE"
if [[ "$DUMP_FILE" == *.age ]]; then
    [[ -n "${AGE_IDENTITY:-}" ]] || fail "backup cifrado com age: defina AGE_IDENTITY com o caminho da chave privada"
    command -v age >/dev/null || fail "age não está instalado"
    step "Decifrando com age"
    SQL_GZ="$WORK_DIR/dump.sql.gz"
    age -d -i "$AGE_IDENTITY" -o "$SQL_GZ" "$DUMP_FILE"
fi
gzip -t "$SQL_GZ" || fail "o gzip do dump está corrompido"

PG_IMAGE=$(docker inspect --format '{{.Config.Image}}' "$PROD_DB_CONTAINER")
TEST_PASSWORD=$(openssl rand -hex 16)

step "Subindo Postgres descartável ($PG_IMAGE)"
docker network create "$TEST_NET" >/dev/null
CREATED_TEST_DB=true
docker run -d --name "$TEST_DB" --network "$TEST_NET" \
    -e POSTGRES_USER="$PGUSER_NAME" -e POSTGRES_PASSWORD="$TEST_PASSWORD" -e POSTGRES_DB="$PGDB_NAME" \
    "$PG_IMAGE" >/dev/null
test_db_ready() { docker exec "$TEST_DB" pg_isready -q -h 127.0.0.1 -U "$PGUSER_NAME" -d "$PGDB_NAME"; }
for _ in $(seq 1 60); do
    test_db_ready && break
    sleep 1
done
test_db_ready || fail "o Postgres de teste não subiu"

step "Aplicando o dump"
START=$(date +%s)
gunzip -c "$SQL_GZ" | docker exec -i "$TEST_DB" psql -q -v ON_ERROR_STOP=1 -U "$PGUSER_NAME" -d "$PGDB_NAME" >/dev/null \
    || fail "o dump não aplicou sem erro"
echo "Aplicado em $(( $(date +%s) - START ))s"

query() {
    docker exec "$1" psql -At -v ON_ERROR_STOP=1 -U "$PGUSER_NAME" -d "$PGDB_NAME" -c "$2"
}

TABLES_SQL="select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1"
PROD_TABLES=$(query "$PROD_DB_CONTAINER" "$TABLES_SQL")
TEST_TABLES=$(query "$TEST_DB" "$TABLES_SQL")

step "Comparando tabelas e contagens (backup x produção agora)"
MISSING=$(comm -23 <(echo "$PROD_TABLES") <(echo "$TEST_TABLES"))
[[ -z "$MISSING" ]] || fail "tabelas de produção ausentes no backup: $(echo $MISSING)"

WARNINGS=0
printf '%-24s %10s %10s\n' "tabela" "backup" "produção"
while read -r table; do
    restored=$(query "$TEST_DB" "select count(*) from \"$table\"")
    current=$(query "$PROD_DB_CONTAINER" "select count(*) from \"$table\"")
    mark=""
    if (( current > 0 && restored == 0 )); then mark="  <- vazia no backup"; WARNINGS=$((WARNINGS + 1)); fi
    printf '%-24s %10s %10s%s\n' "$table" "$restored" "$current" "$mark"
done <<< "$PROD_TABLES"

MIGRATION_SQL="select hash from drizzle.__drizzle_migrations order by created_at desc limit 1"
PROD_MIGRATION=$(query "$PROD_DB_CONTAINER" "$MIGRATION_SQL")
TEST_MIGRATION=$(query "$TEST_DB" "$MIGRATION_SQL") || fail "o backup não tem a tabela de migrações"
if [[ "$PROD_MIGRATION" == "$TEST_MIGRATION" ]]; then
    echo "Última migração: igual à de produção"
else
    echo "Última migração: DIFERENTE da de produção (normal só se houve deploy com migração depois do backup)"
    WARNINGS=$((WARNINGS + 1))
fi

step "Conferindo que a chave atual decripta o backup ($API_IMAGE)"
KEY_ENV=()
[[ -n "${ENCRYPTION_KEYS:-}" ]] && KEY_ENV+=(-e ENCRYPTION_KEYS)
[[ -n "${ENCRYPTION_KEY:-}" ]] && KEY_ENV+=(-e ENCRYPTION_KEY)
(( ${#KEY_ENV[@]} > 0 )) || fail "nem ENCRYPTION_KEY nem ENCRYPTION_KEYS estão definidas em $ENV_FILE"
docker run --rm --network "$TEST_NET" "${KEY_ENV[@]}" \
    -e DATABASE_URL="postgres://${PGUSER_NAME}:${TEST_PASSWORD}@${TEST_DB}:5432/${PGDB_NAME}" \
    "$API_IMAGE" bun src/db/reencrypt.ts --dry-run \
    || fail "há valores que a chave atual não decripta (veja acima)"

step "Conferindo os arquivos do banco restaurado no backup de arquivos"
if backup_remote_configured; then
    KEYS_SQL="select storage_key from document where storage_key is not null union select storage_key from clinical_record where storage_key is not null"
    query "$TEST_DB" "$KEYS_SQL" | LC_ALL=C sort -u > "$WORK_DIR/keys-db"
    rclone lsf -R --files-only --fast-list "r2:${BACKUP_S3_BUCKET}/files/" | LC_ALL=C sort -u > "$WORK_DIR/keys-backup" \
        || fail "não consegui listar r2:${BACKUP_S3_BUCKET}/files/"
    TOTAL_KEYS=$(wc -l < "$WORK_DIR/keys-db")
    LC_ALL=C comm -23 "$WORK_DIR/keys-db" "$WORK_DIR/keys-backup" > "$WORK_DIR/keys-missing"
    MISSING_KEYS=$(wc -l < "$WORK_DIR/keys-missing")
    echo "Arquivos no backup: $((TOTAL_KEYS - MISSING_KEYS)) de $TOTAL_KEYS"
    if (( MISSING_KEYS > 0 )); then
        echo "Ausentes em files/ (procure em files-deleted/):"
        head -n 20 "$WORK_DIR/keys-missing" | sed 's/^/  /'
        (( MISSING_KEYS > 20 )) && echo "  ... e mais $((MISSING_KEYS - 20))"
        WARNINGS=$((WARNINGS + 1))
    fi
else
    echo "Pulado: variáveis BACKUP_S3_* ausentes."
fi

step "Resultado"
if (( WARNINGS > 0 )); then
    echo "Restauração ok, com $WARNINGS aviso(s) acima para conferir."
else
    echo "Restauração ok."
fi
echo "$(date -u +%FT%TZ) restore-test ok: $(basename "$DUMP_FILE") avisos=$WARNINGS" >> "${RESTORE_LOG:-$HOME/restore-test.log}"
