#!/usr/bin/env bash
# Aplica as migrations do Drizzle pelo runner controlado da API (TASK-003). Chamado por `make dev` e `make db-reset`.
# Nunca roda no startup da API/worker; em staging/produção o equivalente é um job one-shot.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
: "${DATABASE_URL:?DATABASE_URL não definido. Copie .env.example para .env (make setup).}"
cd "$root"
exec pnpm --silent --filter @bora-marca/api run db:migrate
