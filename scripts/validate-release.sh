#!/usr/bin/env sh
set -eu

npm run format:check
npm run lint
npm run typecheck
npm test
npm audit --omit=dev
npm run prisma:validate
npm run build
POSTGRES_DB=petora \
POSTGRES_USER=petora \
POSTGRES_PASSWORD=change-me \
APP_ORIGIN=http://localhost:3000 \
SESSION_SECRET=test-session-secret-with-at-least-32-characters \
docker compose -f docker-compose.prod.yml build app
POSTGRES_DB=petora \
POSTGRES_USER=petora \
POSTGRES_PASSWORD=change-me \
APP_ORIGIN=http://localhost:3000 \
SESSION_SECRET=test-session-secret-with-at-least-32-characters \
docker compose -f docker-compose.prod.yml config
