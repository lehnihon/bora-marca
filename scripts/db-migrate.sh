#!/usr/bin/env bash
# Ponto de extensão das migrations. A TASK-003 substitui este stub pelo runner do Drizzle.
# Falha de propósito se alguém definir MIGRATIONS_REQUIRED=1 antes de existir runner.
set -euo pipefail

if [ "${MIGRATIONS_REQUIRED:-0}" = "1" ]; then
  echo "ERRO: não há runner de migrations ainda (entregue na TASK-003)." >&2
  exit 1
fi
echo "Sem migrations a aplicar: o runner chega com a TASK-003."
