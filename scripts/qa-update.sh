#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
PROJECT="${PROJECT:-petora-qa-update}"
BACKUP_DIR="${BACKUP_DIR:-/tmp/petora-qa-update}"

export COMPOSE_PROJECT_NAME="$PROJECT"
export POSTGRES_DB="petora_qa_update"
export POSTGRES_USER="petora_qa_update"
export POSTGRES_PASSWORD="petora_qa_update_password"
export APP_ORIGIN="http://localhost:3012"
export APP_BIND_ADDRESS="127.0.0.1"
export APP_PORT="3012"
export SESSION_SECRET="qa-update-session-secret-with-at-least-32-characters"

cleanup() {
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" down -v --remove-orphans \
    >/dev/null 2>&1 || true
  find "$BACKUP_DIR" -maxdepth 1 -type f -name 'petora-*.dump' \
    -exec rm -f {} \;
  rmdir "$BACKUP_DIR" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" up -d --build --wait

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" exec -T database \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 \
  -c "CREATE TABLE qa_update_marker (value TEXT NOT NULL); INSERT INTO qa_update_marker VALUES ('persisted');"

container="$(
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps -q database
)"
volume="$(
  docker inspect "$container" --format \
    '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}'
)"

COMPOSE_PROJECT_NAME="$PROJECT" \
COMPOSE_FILE="$COMPOSE_FILE" \
BACKUP_DIR="$BACKUP_DIR" \
scripts/update.sh

value="$(
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" exec -T database \
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc \
    "SELECT value FROM qa_update_marker;"
)"
updated_volume="$(
  docker inspect "$(
    docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps -q database
  )" --format \
    '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}'
)"

if [ "$value" != "persisted" ]; then
  echo "Update QA gagal: marker database hilang." >&2
  exit 1
fi
if [ "$volume" != "$updated_volume" ]; then
  echo "Update QA gagal: volume database berubah." >&2
  exit 1
fi

curl --fail --silent --show-error "http://127.0.0.1:$APP_PORT/api/health" \
  >/dev/null

echo "Update QA berhasil: marker dan volume tetap ada."
