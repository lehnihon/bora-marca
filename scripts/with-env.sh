#!/usr/bin/env bash
# Carrega .env sem sobrescrever variáveis já definidas no ambiente e executa o comando.
# Variáveis do ambiente sempre vencem o .env: `APP_ENV=ci make db-reset` precisa ser recusado.
# Uso: with-env.sh <comando> [args...]   (ENV_FILE altera o arquivo; padrão: .env)
set -euo pipefail

env_file="${ENV_FILE:-.env}"

if [ -f "$env_file" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    case "$line" in '' | '#'*) continue ;; esac
    key="${line%%=*}"
    [ "$key" != "$line" ] || continue
    key="${key#export }"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    [ -z "${!key+x}" ] || continue
    value="${line#*=}"
    case "$value" in
      \"*\") value="${value#\"}" value="${value%\"}" ;;
      \'*\') value="${value#\'}" value="${value%\'}" ;;
    esac
    export "$key=$value"
  done <"$env_file"
fi

exec "$@"
