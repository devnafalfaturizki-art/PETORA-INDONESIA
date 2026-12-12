#!/bin/sh
set -eu

echo "Applying Prisma migrations..."
node node_modules/prisma/build/index.js migrate deploy

echo "Starting PETORA..."
exec "$@"
