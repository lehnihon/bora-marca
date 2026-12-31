---
task_id: TASK-057
title: professional-proposals-sheet
status: done
phase: PHASE-001Z
depends_on:
  - TASK-056
requirements:
  - FR-REQUEST-009
implementation_status: completed
branch_suggestion: feature/TASK-057-professional-proposals-sheet
---

# TASK-057 — Professional proposals sheet

## Objetivo

Responder propostas em um painel e mover as categorias para a configuração do negócio.

## Contexto

Pedido do usuário em 2026-12-31.

## Dependências

- [TASK-056](TASK-056-plan-badge-and-showcase-profile.md): trabalho anterior da mesma rodada.

## Critérios de aceite

- [x] `AC-01` — Tocar na proposta, na lista ou no Hoje, abre o painel com o formulário.
- [x] `AC-02` — Dispensar é um X com confirmação.
- [x] `AC-03` — “Categorias que você recebe” fica nas configurações; nova promoção sem o cartão de créditos.

## Progress log

- `2026-12-31` — Testes de app, web e API passam; lista e categorias conferidas no web. Painel não conferido no simulador.
- `2026-12-31` — Commit a pedido do usuário sem `make validate` nem `make test-queue`, que ficam pendentes.
