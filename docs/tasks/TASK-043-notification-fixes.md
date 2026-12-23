---
task_id: TASK-043
title: Fix reminder date, wording and quiet hours
status: in_progress
phase: PHASE-001P
depends_on:
  - TASK-041
requirements:
  - FR-NOTIFICATION-009
  - FR-NOTIFICATION-015
implementation_status: in_progress
branch_suggestion: feat/TASK-043-notification-fixes
---

# TASK-043 — Fix reminder date, wording and quiet hours

## Objetivo

Lembretes com data, texto e horário certos.

## Escopo

- Caixa ordenada por `scheduled_for`; textos com serviço e, para quem atende, primeiro nome do cliente.
- 1h e `immediate` fora do silêncio; profissional só 1h; alerta criado mesmo sem push.

## Não escopo

Contas externas de push (`TASK-034`) e avisos de expiração de orçamento, pedido ou promoção.

## Passos de implementação

1. - [x] `STEP-01` — Implementação.
2. - [x] `STEP-02` — Testes automatizados.
3. - [ ] `STEP-03` — Conferência visual no Android e no navegador.

## Critérios de aceite

- [x] `AC-01` — `apps/api/test/inbox.test.ts` e `booking.test.ts`.
- [ ] `AC-02` — Revisão visual.

## Progress log

- `2026-12-23` — Implementado e testado na API.

## Evidências de conclusão

`2026-12-23` — `make validate` (API 480 testes, mobile 41 suítes, web 117, admin 58) e `make test-queue` (13) passaram.
- No Android, a conta de profissional mostra só “Lembrar 1 hora antes”. Os textos dos lembretes não foram vistos em tela.
