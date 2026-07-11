#!/bin/sh
set -e

# Aplica migrations pendentes no SQLite do volume persistente antes de subir
# o servidor. Idempotente — seguro rodar a cada boot do container.
npx prisma migrate deploy

exec npm run start
