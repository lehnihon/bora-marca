---
task_id: TASK-056
title: plan-badge-and-showcase-profile
status: done
phase: PHASE-001Z
depends_on:
  - TASK-055
requirements:
  - FR-SUBSCRIPTION-005
  - FR-PROFILE-003
implementation_status: completed
branch_suggestion: feature/TASK-056-plan-badge-and-showcase-profile
---

# TASK-056 — Plan badge and showcase profile

## Objetivo

Mostrar o plano no próprio perfil e ter um perfil pago de exemplo no seed.

## Contexto

Pedido do usuário em 2026-12-31.

## Dependências

- [TASK-055](TASK-055-plan-tiers-business-limit.md): trabalho anterior da mesma rodada.

## Critérios de aceite

- [x] `AC-01` — Selo no próprio perfil do cliente e do profissional; o do cliente não aparece a profissionais.
- [x] `AC-02` — “Elétrica Exemplo Plus” tem logo, capa, galeria, itens, horários e promoção.

## Progress log

- `2026-12-31` — Perfil público conferido no web (`/profiles/eletrica-exemplo-plano`).
- `2026-12-31` — Commit a pedido do usuário sem `make validate` nem `make test-queue`, que ficam pendentes.
