#!/usr/bin/env bash
# Guard para operações destrutivas ou de dados de desenvolvimento (db-seed, db-reset).
# Uso: guard-dev-only.sh <operação> [--confirm-destructive]
# Falha (exit 1) fora de APP_ENV=development, com banco remoto ou sem confirmação explícita.
set -euo pipefail

operation="${1:-operação}"
destructive="${2:-}"

fail() {
  echo "ERRO ($operation): $1" >&2
  exit 1
}

[ "${APP_ENV:-}" = "development" ] || fail "APP_ENV='${APP_ENV:-<vazio>}'. Seeds e resets só rodam com APP_ENV=development."

host="${POSTGRES_HOST:-localhost}"
case "$host" in
  localhost | 127.0.0.1 | ::1 | postgres) ;;
  *) fail "POSTGRES_HOST='$host' não é local. Recusado." ;;
esac

[ -n "${POSTGRES_DB:-}" ] || fail "POSTGRES_DB não definido. Copie .env.example para .env."

if [ "$destructive" = "--confirm-destructive" ]; then
  expected="${POSTGRES_DB}"
  if [ -n "${CONFIRM_DB_NAME:-}" ]; then
    answer="$CONFIRM_DB_NAME"
  elif [ -t 0 ]; then
    echo "Isto vai APAGAR e recriar o banco '$expected'. Digite o nome do banco para confirmar:" >&2
    read -r answer
  else
    fail "confirmação necessária. Defina CONFIRM_DB_NAME=$expected para executar sem terminal interativo."
  fi
  [ "$answer" = "$expected" ] || fail "confirmação incorreta. Nada foi alterado."
fi

echo "Guard OK ($operation, APP_ENV=development, host=$host)."
