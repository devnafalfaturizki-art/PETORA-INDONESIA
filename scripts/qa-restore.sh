#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
PROJECT="${PROJECT:-petora-qa-restore}"
BACKUP_DIR="${BACKUP_DIR:-/tmp/petora-qa-restore}"
BACKUP_FILE="${BACKUP_DIR}/restore-test.dump"

export COMPOSE_PROJECT_NAME="$PROJECT"
export POSTGRES_DB="petora_qa_restore"
export POSTGRES_USER="petora_qa_restore"
export POSTGRES_PASSWORD="petora_qa_restore_password"
export APP_ORIGIN="http://localhost:3011"
export APP_BIND_ADDRESS="127.0.0.1"
export APP_PORT="3011"
export SESSION_SECRET="qa-restore-session-secret-with-at-least-32-characters"

cleanup() {
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" down -v --remove-orphans \
    >/dev/null 2>&1 || true
  rm -f "$BACKUP_FILE"
  rmdir "$BACKUP_DIR" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" up -d --build --wait

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" exec -T database \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 \
  -c "CREATE TABLE qa_restore_marker (value TEXT NOT NULL); INSERT INTO qa_restore_marker VALUES ('before_restore');"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" exec -T database \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom \
  > "$BACKUP_FILE"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" exec -T database \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 \
  -c "UPDATE qa_restore_marker SET value = 'after_backup';"

CONFIRM_RESTORE=YES \
COMPOSE_PROJECT_NAME="$PROJECT" \
COMPOSE_FILE="$COMPOSE_FILE" \
scripts/restore.sh "$BACKUP_FILE"

value="$(
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" exec -T database \
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc \
    "SELECT value FROM qa_restore_marker;"
)"

if [ "$value" != "before_restore" ]; then
  echo "Restore QA gagal: marker tidak pulih." >&2
  exit 1
fi

echo "Restore QA berhasil: marker pulih."
