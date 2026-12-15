#!/usr/bin/env bash
# Apaga e recria o banco local. Só roda depois do guard (APP_ENV=development, host local, confirmação).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
compose="${COMPOSE_BIN:-docker compose}"

"$here/guard-dev-only.sh" db-reset --confirm-destructive

: "${POSTGRES_USER:?POSTGRES_USER não definido}"
$compose exec -T postgres psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres \
  -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE)" \
  -c "CREATE DATABASE \"$POSTGRES_DB\""

"$here/db-migrate.sh"
