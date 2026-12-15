#!/usr/bin/env bash
# Aguarda o healthcheck do container postgres do compose.yaml ficar "healthy".
# Uso: wait-for-postgres.sh [timeout_segundos]   (padrão: 60)
set -euo pipefail

timeout="${1:-60}"
compose="${COMPOSE_BIN:-docker compose}"
deadline=$((SECONDS + timeout))

while true; do
  cid="$($compose ps -q postgres 2>/dev/null || true)"
  if [ -n "$cid" ]; then
    status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}no-healthcheck{{end}}' "$cid" 2>/dev/null || echo unknown)"
    case "$status" in
      healthy) echo "PostgreSQL saudável."; exit 0 ;;
      no-healthcheck) echo "ERRO: o serviço postgres não declara healthcheck." >&2; exit 1 ;;
    esac
  fi
  if [ "$SECONDS" -ge "$deadline" ]; then
    echo "ERRO: PostgreSQL não ficou saudável em ${timeout}s. Veja: make logs" >&2
    exit 1
  fi
  sleep 1
done
