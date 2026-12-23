---
task_id: TASK-041
title: Alerts area with unread count in app and web
status: done
phase: PHASE-001N
depends_on:
  - TASK-007
requirements:
  - FR-NOTIFICATION-001
  - AC-MVP-010
implementation_status: completed
branch_suggestion: feat/TASK-041-alerts-inbox
---

# TASK-041 — Alerts area with unread count in app and web

## Objetivo

Deixar os alertas visíveis no app e na web: sino com contador, últimos não lidos na home e lista com lido e não lido.

## Contexto

Pedido do usuário em `2026-12-23`: os avisos existiam só em Conta, sem contador nem destaque.

## Dependências

[TASK-007](TASK-007-notifications-whatsapp.md).

## Escopo

- `notifications.read_at` e rotas de contagem, leitura e leitura em massa.
- Sino no lugar da cidade nas telas das abas (cliente e profissional) e no topo do desktop.
- Bloco de alertas na home e no Hoje; lista com Hoje/Antes.

## Não escopo

Push no navegador e preferências novas.

## Passos de implementação

1. - [x] `STEP-01` — Migration, contratos e API.
2. - [x] `STEP-02` — App.
3. - [x] `STEP-03` — Web.
4. - [x] `STEP-04` — Revisão no emulador e no navegador.

## Critérios de aceite

- [x] `AC-01` — Contagem, leitura e leitura em massa só da própria conta (`apps/api/test/inbox.test.ts`).
- [x] `AC-02` — Sino, bloco e lista conferidos no app e na web (celular e desktop).
- [x] `AC-03` — Um pedido real gera o alerta para o profissional.

## Arquivos e módulos

- `apps/api/src/modules/notifications/`, `apps/mobile/components/`, `apps/web/components/`.

## Progress log

- `2026-12-23` — API, app e web implementados.

## Evidências de conclusão

`2026-12-23`: `make validate` e `make test-queue` sem falhas; sino, bloco e lista conferidos no Android (emulador) e na web (celular e desktop); pedido aberto de conta de teste gerou o alerta do profissional, que abriu a oportunidade.
