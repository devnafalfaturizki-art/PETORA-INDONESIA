#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
PROJECT="${PROJECT:-petora-qa-e2e}"
APP_PORT="${APP_PORT:-3013}"

export COMPOSE_PROJECT_NAME="$PROJECT"
export POSTGRES_DB="petora_qa_e2e"
export POSTGRES_USER="petora_qa_e2e"
export POSTGRES_PASSWORD="petora_qa_e2e_password"
export APP_ORIGIN="http://127.0.0.1:$APP_PORT"
export APP_BIND_ADDRESS="127.0.0.1"
export APP_PORT
export SESSION_SECRET="qa-e2e-session-secret-with-at-least-32-characters"

cleanup() {
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" down -v --remove-orphans \
    >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" up -d --build --wait

PLAYWRIGHT_BASE_URL="http://127.0.0.1:$APP_PORT" \
  npx playwright test

echo "E2E QA berhasil: setup wizard dan login terverifikasi."
