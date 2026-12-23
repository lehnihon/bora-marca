---
task_id: TASK-044
title: Separate customer and professional accounts
status: done
phase: PHASE-001Q
depends_on:
  - TASK-005
requirements:
  - FR-ACCOUNT-002
  - FR-ACCOUNT-006
  - FR-ACCOUNT-007
implementation_status: completed
branch_suggestion: feat/TASK-044-separate-accounts
---

# TASK-044 — Separate customer and professional accounts

## Objetivo

Conta de cliente ou de profissional ([ADR 0026](../adr/0026-separate-customer-and-professional-accounts.md)).

## Escopo

- Tipo no cadastro, autorização na API, navegação no app e web.
- Perfil criado do zero e aprovação no admin.
- Seed com um cliente e um profissional.

## Não escopo

Contas externas de push (`TASK-034`) e avisos de expiração de orçamento, pedido ou promoção.

## Passos de implementação

1. - [x] `STEP-01` — Implementação.
2. - [x] `STEP-02` — Testes automatizados.
3. - [x] `STEP-03` — Conferência visual no Android e no navegador.

## Critérios de aceite

- [x] `AC-01` — Negativas por tipo e aprovação (`apps/api/test/account-type.test.ts`).
- [x] `AC-02` — Telas testadas (mobile `business-entry`, admin `business-approvals`).
- [x] `AC-03` — Fluxo completo conferido no Android e no navegador.

## Progress log

- `2026-12-23` — API, app, web e admin implementados.

## Evidências de conclusão

`2026-12-23` — `make validate` (API 480 testes, mobile 41 suítes, web 117, admin 58) e `make test-queue` (13) passaram.
- Navegador: cadastro, “Criar meu perfil” e aprovação em “Perfis novos”. Android (emulador): entrada do profissional, abas, aba Negócio e alertas de aprovação e de pedido novo; o pedido do cliente foi criado pela API. O cadastro no app só foi coberto por teste de tela.
