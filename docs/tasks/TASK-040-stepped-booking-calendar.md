---
task_id: TASK-040
title: Stepped booking with availability calendar
status: done
phase: PHASE-001M
depends_on:
  - TASK-008
  - TASK-023
requirements:
  - FR-BOOKING-019
implementation_status: implemented
branch_suggestion: feat/TASK-040-stepped-booking-calendar
---

# TASK-040 — Stepped booking with availability calendar

## Objetivo

Agendar em etapas, escolhendo o dia num calendário que já mostra os dias sem atendimento, no app (prioridade) e na web.

## Contexto

Pedido do usuário em `2026-12-23`. Vale para a aba Marcar e para a página do profissional.

## Dependências

[TASK-008](TASK-008-scheduled-bookings.md) e [TASK-023](TASK-023-instant-booking-and-limits.md).

## Escopo

- API de dias com horário livre, por negócio e por categoria na cidade.
- Calendário e etapas no app e na web.

## Não escopo

Remarcação (data e hora digitadas) e sincronização com calendários externos.

## Passos de implementação

1. - [x] `STEP-01` — Contratos e API dos dias disponíveis.
2. - [x] `STEP-02` — App.
3. - [x] `STEP-03` — Web.
4. - [x] `STEP-04` — Documentação e validação.

## Critérios de aceite

- [x] `AC-01` — Os dois caminhos de agendamento seguem em etapas, com volta à etapa anterior.
- [x] `AC-02` — Dia sem horário livre aparece desabilitado antes do toque, sem depender só de cor.
- [x] `AC-03` — Calendário e lista de horários usam a mesma regra da reserva.
- [x] `AC-04` — `make validate` passa e há revisão visual no app e na web.

## Progress log

- `2026-12-23` — Criada com plano aprovado pelo usuário.
- `2026-12-23` — Implementada em contratos, API, app e web. O voltar de etapa ficou no topo, ao lado de "Etapa X de N", para não competir com o botão principal.
- `2026-12-23` — A consulta por categoria passou a ler as agendas em lote: com 50 negócios sintéticos no banco de teste, de 566 para 24 consultas (cerca de 1,3 s para 0,2–0,3 s localmente). `make validate` (API 463) e `make test-queue` passaram.

## Evidências de conclusão

- `make validate` (API 462, mobile 150, web 115, admin 57, site 32, contracts 19, brand 15) e `make test-queue` (13) passaram em `2026-12-23`.
- Emulador Android (Pixel 3a, API 33): pela página do profissional, etapas, calendário e voltar do aparelho; pela aba Marcar, reserva concluída. Dia sem atendimento aparece riscado e o horário já reservado some da lista.
- Web (375x812 e desktop): os dois caminhos, com reserva concluída pela aba Marcar e a mensagem de limite de horários mantida.
- Não conferidos: iOS, aparelho físico e leitor de tela.
