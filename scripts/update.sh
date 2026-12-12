#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
ROOT_DIR="$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)"

echo "Membuat backup sebelum update..."
COMPOSE_FILE="$COMPOSE_FILE" \
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}" \
"$SCRIPT_DIR/backup.sh"

docker compose -f "$COMPOSE_FILE" pull database
docker compose -f "$COMPOSE_FILE" build app
docker compose -f "$COMPOSE_FILE" up -d --force-recreate --wait

echo "Update selesai. Periksa health endpoint dan log aplikasi."
