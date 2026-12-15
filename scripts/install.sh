#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker tidak tersedia." >&2
  exit 1
fi

if ! command -v openssl >/dev/null 2>&1; then
  echo "OpenSSL tidak tersedia." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose plugin tidak tersedia." >&2
  exit 1
fi

if [ ! -f .env ]; then
  if [ ! -f .env.example ]; then
    echo ".env.example tidak ditemukan." >&2
    exit 1
  fi
  cp .env.example .env
fi

if ! grep -q '^SESSION_SECRET="replace-with-' .env; then
  :
else
  secret="$(openssl rand -hex 48)"
  sed -i "s|^SESSION_SECRET=.*|SESSION_SECRET=\"$secret\"|" .env
fi

if ! grep -q '^CRON_SECRET="replace-with-' .env; then
  :
else
  cron_secret="$(openssl rand -hex 48)"
  sed -i "s|^CRON_SECRET=.*|CRON_SECRET=\"$cron_secret\"|" .env
fi

if ! grep -q '^POSTGRES_PASSWORD="change-me"' .env; then
  :
else
  password="$(openssl rand -hex 32)"
  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=\"$password\"|" .env
fi

chmod 600 .env
docker compose -f "$COMPOSE_FILE" up -d --build

echo "PETORA sedang berjalan. Buka APP_ORIGIN dari .env untuk setup pertama."
