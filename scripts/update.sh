#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"

echo "Membuat backup sebelum update..."
scripts/backup.sh

docker compose -f "$COMPOSE_FILE" pull database
docker compose -f "$COMPOSE_FILE" build app
docker compose -f "$COMPOSE_FILE" up -d --force-recreate app

echo "Update selesai. Periksa health endpoint dan log aplikasi."
