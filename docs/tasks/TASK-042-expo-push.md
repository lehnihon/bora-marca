---
task_id: TASK-042
title: Phone push notifications with Expo
status: blocked
phase: PHASE-001O
depends_on:
  - TASK-007
requirements:
  - FR-NOTIFICATION-001
  - DEP-COMMS-001
implementation_status: in_progress
branch_suggestion: feat/TASK-042-expo-push
---

# TASK-042 — Phone push notifications with Expo

## Objetivo

Fazer os avisos chegarem ao celular pelo Expo Push ([ADR 0025](../adr/0025-expo-push.md)).

## Contexto

O port de push existia sem fornecedor e o app não registrava aparelho.

## Dependências

[TASK-007](TASK-007-notifications-whatsapp.md).

## Escopo

- Sender da Expo na API, com revogação de aparelho inválido.
- App: explicação antes da permissão, registro, revogação ao sair e toque abrindo o destino.

## Não escopo

Push no navegador, recibos de entrega e contas externas (`TASK-034`).

## Passos de implementação

1. - [x] `STEP-01` — Sender e configuração.
2. - [x] `STEP-02` — App.
3. - [ ] `STEP-03` — Novo build e conferência em aparelho.

## Critérios de aceite

- [x] `AC-01` — Sender testado com servidor simulado (`apps/api/test/expo-push.test.ts`).
- [x] `AC-02` — Permissão só ao toque e registro do aparelho (`apps/mobile/test/push.test.tsx`).
- [ ] `AC-03` — Push recebido em aparelho real (depende de `TASK-034`).

## Arquivos e módulos

- `apps/api/src/modules/notifications/channels.ts`, `apps/mobile/lib/push.ts`.

## Progress log

- `2026-12-23` — API e app implementados; sem `projectId` do EAS o app não pede permissão.
- `2026-12-24` — Bloqueada: falta `projectId` do EAS, Firebase e aparelho (`TASK-034` `AC-08`); responsável: usuário; desbloqueia quando as contas existirem.

## Evidências de conclusão

Pendentes.
