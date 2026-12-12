#!/usr/bin/env sh
set -eu

export DATABASE_URL="${DATABASE_URL:-postgresql://petora:test@127.0.0.1:5432/petora}"
export APP_ORIGIN="${APP_ORIGIN:-http://localhost:3000}"
export SESSION_SECRET="${SESSION_SECRET:-release-check-session-secret-with-at-least-32-characters}"
export POSTGRES_DB="${POSTGRES_DB:-petora}"
export POSTGRES_USER="${POSTGRES_USER:-petora}"
export POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-change-me}"

npm run format:check
npm run lint
npm run typecheck
npm test
npm audit --omit=dev
npm run prisma:validate
npm run build
docker compose -f docker-compose.prod.yml build app
docker compose -f docker-compose.prod.yml config
