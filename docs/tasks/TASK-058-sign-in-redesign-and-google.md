---
task_id: TASK-058
title: sign-in-redesign-and-google
status: in_progress
phase: PHASE-001Z
depends_on:
  - TASK-057
requirements:
  - FR-AUTH-001
implementation_status: partial
branch_suggestion: feature/TASK-058-sign-in-redesign-and-google
---

# TASK-058 — Sign-in redesign and Google

## Objetivo

Redesenhar entrar e criar conta e oferecer entrada pelo Google.

## Contexto

Pedido do usuário em 2026-12-31.

## Dependências

- [TASK-057](TASK-057-professional-proposals-sheet.md): trabalho anterior da mesma rodada.

## Critérios de aceite

- [x] `AC-01` — Telas novas no web e no app.
- [x] `AC-02` — Botão do Google só aparece com as credenciais no servidor.
- [ ] `AC-03` — Entrada e cadastro pelo Google testados com credenciais reais, no web e no app.

## Progress log

- `2026-12-31` — Telas conferidas no web e no simulador iOS. Falta o usuário criar as chaves (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).
- `2026-12-31` — Commit a pedido do usuário sem `make validate` nem `make test-queue`, que ficam pendentes.
