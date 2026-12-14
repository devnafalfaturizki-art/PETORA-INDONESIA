#!/usr/bin/env sh
# Backup PETORA: PostgreSQL dump + uploaded files + manifest + checksums.
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
UPLOAD_DIR="${UPLOAD_DIR:-./storage}"

usage() {
  echo "Usage: $0 [--verify DIR]"
  exit 1
}

if [ "${1:-}" = "--verify" ]; then
  [ "$#" -eq 2 ] || usage
  VERIFY_DIR="$2"
  if [ ! -f "$VERIFY_DIR" ]; then
    echo "Backup tidak ditemukan: $VERIFY_DIR" >&2
    exit 1
  fi
  if ! (cd "$VERIFY_DIR" && sha256sum -c "$(basename "$VERIFY_DIR").checksums.txt" >/dev/null 2>&1); then
    echo "Checksum backup gagal: $VERIFY_DIR" >&2
    exit 1
  fi
  if [ ! -f "$VERIFY_DIR.manifest.json" ]; then
    echo "Manifest backup tidak ditemukan: $VERIFY_DIR.manifest.json" >&2
    exit 1
  fi
  echo "Backup terverifikasi: $VERIFY_DIR"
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

# 2. Uploaded files
: > "$FILES_LIST"
if [ -d "$UPLOAD_DIR" ]; then
  (cd "$UPLOAD_DIR" && find . -type f -print 2>/dev/null | sort) > "$FILES_LIST"
  if [ -s "$FILES_LIST" ]; then
    tar -czf "${TARGET}.files.tar.gz" -C "$UPLOAD_DIR" . || true
  fi
fi

# 3. Manifest
cat > "$MANIFEST" <<MANIFEST_EOF
{
  "createdAt": "${TIMESTAMP}",
  "components": ["postgresql", "uploadedFiles"]
}
MANIFEST_EOF

# 4. Checksums
: > "$CHECKSUMS"
sha256sum "$DUMP" >> "$CHECKSUMS" || true
if [ -s "$FILES_LIST" ]; then
  while IFS= read -r f; do
    if [ -f "$UPLOAD_DIR/$f" ]; then
      sha256sum "$UPLOAD_DIR/$f" >> "$CHECKSUMS" || true
    fi
  done < "$FILES_LIST"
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
