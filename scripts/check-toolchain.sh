#!/usr/bin/env bash
# Valida Node e pnpm contra os pins do repositório (.nvmrc e package.json#packageManager).
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
want_node="$(tr -d '[:space:]' < "$root/.nvmrc")"
want_pnpm="$(sed -n 's/.*"packageManager": *"pnpm@\([^"]*\)".*/\1/p' "$root/package.json")"

command -v node >/dev/null 2>&1 || { echo "ERRO: Node.js não encontrado. Instale a versão $want_node (veja .nvmrc)." >&2; exit 1; }
have_node="$(node --version | sed 's/^v//')"
[ "${have_node%%.*}" = "$want_node" ] || { echo "ERRO: Node $have_node em uso; o projeto exige a linha $want_node (.nvmrc)." >&2; exit 1; }

command -v pnpm >/dev/null 2>&1 || { echo "ERRO: pnpm não encontrado. Rode 'corepack enable' e tente de novo (versão esperada: $want_pnpm)." >&2; exit 1; }
have_pnpm="$(pnpm --version)"
[ "$have_pnpm" = "$want_pnpm" ] || { echo "ERRO: pnpm $have_pnpm em uso; esperado $want_pnpm (corepack enable)." >&2; exit 1; }

echo "Toolchain OK: node $have_node, pnpm $have_pnpm."
