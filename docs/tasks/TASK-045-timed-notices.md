---
task_id: TASK-045
title: Time-based notices
status: done
phase: PHASE-001R
depends_on:
  - TASK-043
requirements:
  - FR-NOTIFICATION-016
implementation_status: done
branch_suggestion: feat/TASK-045-timed-notices
---

# TASK-045 — Time-based notices

## Objetivo

Avisos que faltavam.

## Escopo

- Avaliar, dar baixa, agenda do dia, data combinada, proposta não escolhida e fim do plano (`modules/follow-ups`).

## Não escopo

Contas externas de push (`TASK-034`) e avisos de expiração de orçamento, pedido ou promoção.

## Passos de implementação

1. - [x] `STEP-01` — Implementação.
2. - [x] `STEP-02` — Testes automatizados.
3. - [x] `STEP-03` — Conferência visual no Android e no navegador.

## Critérios de aceite

- [x] `AC-01` — Sem duplicar (`apps/api/test/follow-ups.test.ts`, `open-requests.test.ts`).
- [x] `AC-02` — Revisão visual.

## Progress log

- `2026-12-23` — Implementado e testado na API.
- `2026-12-24` — Revisão visual concluída; task encerrada. O lembrete de data combinada para quem atende não leva o nome do cliente.

## Evidências de conclusão

`2026-12-23` — `make validate` (API 480 testes, mobile 41 suítes, web 117, admin 58) e `make test-queue` (13) passaram.
- Os avisos por tempo não foram vistos em tela.
- `2026-12-24` — Revisão visual: avisos gerados no ambiente local e conferidos na web (375px, cliente e profissional, sem rolagem horizontal) e no app Android (profissional). Os lembretes futuros tiveram o `scheduled_for` antecipado no banco local para aparecer. Não conferidos: iOS e aparelho físico.
