#!/usr/bin/env sh
# Backup PETORA: PostgreSQL dump + uploaded files + manifest + checksums.
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
UPLOAD_DIR="${UPLOAD_DIR:-./storage}"

usage() {
  echo "Usage: $0 [--verify PREFIX]"
  exit 1
}

if [ "${1:-}" = "--verify" ]; then
  [ "$#" -eq 2 ] || usage
  VERIFY_PREFIX="$2"
  VERIFY_DUMP="${VERIFY_PREFIX}.dump"
  VERIFY_MANIFEST="${VERIFY_PREFIX}.manifest.json"
  VERIFY_CHECKSUMS="${VERIFY_PREFIX}.checksums.txt"
  if [ ! -f "$VERIFY_DUMP" ]; then
    echo "Backup tidak ditemukan: $VERIFY_DUMP" >&2
    exit 1
  fi
  if [ ! -f "$VERIFY_MANIFEST" ]; then
    echo "Manifest backup tidak ditemukan: $VERIFY_MANIFEST" >&2
    exit 1
  fi
  if [ ! -f "$VERIFY_CHECKSUMS" ]; then
    echo "Checksum backup tidak ditemukan: $VERIFY_CHECKSUMS" >&2
    exit 1
  fi
  if ! sha256sum -c "$VERIFY_CHECKSUMS" >/dev/null 2>&1; then
    echo "Checksum backup gagal: $VERIFY_PREFIX" >&2
    exit 1
  fi
  echo "Backup terverifikasi: $VERIFY_PREFIX"
  exit 0
fi

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET="${BACKUP_DIR}/petora-${TIMESTAMP}"
DUMP="${TARGET}.dump"
MANIFEST="${TARGET}.manifest.json"
CHECKSUMS="${TARGET}.checksums.txt"
FILES_LIST="${TARGET}.files.txt"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

# 1. PostgreSQL dump
if ! docker compose -f "$COMPOSE_FILE" exec -T database sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$DUMP"; then
  echo "Backup gagal: dump PostgreSQL tidak dapat dibuat." >&2
  exit 1
fi

# 2. Uploaded files from petora_uploads volume
UPLOADS_TAR="${TARGET}.files.tar.gz"
docker run --rm -v petora_uploads:/data -v "$(pwd)/$BACKUP_DIR":/backup alpine tar -czf "/backup/$(basename "$UPLOADS_TAR")" -C /data .

# 3. Manifest
cat > "$MANIFEST" <<MANIFEST_EOF
{
  "createdAt": "${TIMESTAMP}",
  "components": ["postgresql", "uploadedFiles"]
}
MANIFEST_EOF

# 4. Checksums
: > "$CHECKSUMS"
sha256sum "$DUMP" >> "$CHECKSUMS"
if [ -f "$UPLOADS_TAR" ]; then
  sha256sum "$UPLOADS_TAR" >> "$CHECKSUMS"
fi

chmod 600 "$DUMP" "$CHECKSUMS"
echo "Backup database dibuat: $DUMP"
echo "Backup lengkap di: $TARGET.dump, $TARGET.manifest.json, $TARGET.checksums.txt"

# 5. Verify backup
if ! sh "$0" --verify "$TARGET"; then
  echo "Verifikasi backup gagal." >&2
  exit 1
fi
echo "Backup terverifikasi."
