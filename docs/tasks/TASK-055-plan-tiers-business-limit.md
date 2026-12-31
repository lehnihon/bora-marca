---
task_id: TASK-055
title: plan-tiers-business-limit
status: done
phase: PHASE-001Z
depends_on:
  - TASK-054
requirements:
  - FR-SUBSCRIPTION-002
  - FR-REQUEST-014
implementation_status: completed
branch_suggestion: feature/TASK-055-plan-tiers-business-limit
---

# TASK-055 — Plan tiers and business limit

## Objetivo

Limitar negócios por plano, criar o Profissional Plus 3 e dar créditos mensais ao cliente.

## Contexto

Pedido do usuário em 2026-12-31.

## Dependências

- [TASK-054](TASK-054-simpler-appointment-flow.md): trabalho anterior da mesma rodada.

## Critérios de aceite

- [x] `AC-01` — Cadastro e reivindicação respeitam o limite do plano, também com pedidos simultâneos.
- [x] `AC-02` — Plus 3 dá as vantagens aos três negócios do dono.
- [x] `AC-03` — Entradas mensais do cliente não duplicam e respeitam o saldo máximo 5.

## Progress log

- `2026-12-31` — Testes de planos, créditos, cobrança e reivindicação passam. Troca direta de Plus para Plus 3 no mesmo negócio não existe.
- `2026-12-31` — Commit a pedido do usuário sem `make validate` nem `make test-queue`, que ficam pendentes.
