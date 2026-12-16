#!/usr/bin/env bash
# Testes distribuídos da fila contra um Redis real. Sem REDIS_URL, sobe um contêiner descartável numa porta livre
# e o remove ao terminar (Redis não faz parte do desenvolvimento local, ADR 0002).
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -z "${REDIS_URL:-}" ]; then
  container="$(docker run -d --rm -p 127.0.0.1::6379 redis:7-alpine)"
  trap 'docker stop "$container" >/dev/null' EXIT
  for _ in $(seq 1 30); do
    docker exec "$container" redis-cli ping >/dev/null 2>&1 && break
    sleep 1
  done
  export REDIS_URL="redis://$(docker port "$container" 6379/tcp | head -n 1)"
fi

pnpm --filter @bora-marca/contracts run build
scripts/with-env.sh pnpm --filter @bora-marca/api run test:queue
