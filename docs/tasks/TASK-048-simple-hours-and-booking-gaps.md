---
task_id: TASK-048
title: Numbered steps, simple working hours and booking gaps
status: done
phase: PHASE-001U
depends_on:
  - TASK-047
requirements:
  - FR-BOOKING-019
  - FR-BOOKING-020
  - FR-BOOKING-021
implementation_status: done
branch_suggestion: feat/TASK-048-simple-hours-and-booking-gaps
---

# TASK-048 — Numbered steps, simple working hours and booking gaps

## Objetivo

Deixar as etapas da marcação claras, o expediente simples de ajustar e fechar as brechas encontradas na revisão.

## Contexto

Pedido do usuário em `2026-12-29`, testando o web. O banco local só tinha segunda 08:00–18:00.

## Dependências

[TASK-047](TASK-047-professional-rows-and-distance.md).

## Escopo

- Etapas numeradas com voltar à esquerda, no web e no app.
- Formulário de expediente, folgas e extras, antecedência mínima e aviso do que falta.
- Correções na disponibilidade e dados de teste no seed.

## Fora de escopo

- Mudar os limites anti-abuso (1 por profissional, 3 futuros).
- Intervalo entre atendimentos (`buffer_minutes`) na interface.

## Checklist

- [x] STEP-01 — Corrigir a disponibilidade na API, com migration `0049`.
- [x] STEP-02 — Semear serviços, horários e equipe no banco local.
- [x] STEP-03 — Etapas numeradas.
- [x] STEP-04 — Horários no web e no app.

## Critérios de aceite

- [x] AC-01 — Quem trabalha sozinho não recebe duas marcações no mesmo horário.
- [x] AC-02 — Equipe fora da agenda, antecedência e falta de expediente impedem a marcação.
- [x] AC-03 — Um horário vale para vários dias, e o ajuste por dia continua disponível.

## Validação

`make validate`, `make test-queue` e conferência no navegador.

## Progress log

- `2026-12-29` — Plano aprovado e implementado. A mensagem de limite passou a citar também o limite por profissional.

## Evidências de conclusão

- `make validate` e `make test-queue` passaram em `2026-12-29`; brechas cobertas em `apps/api/test/booking-gaps.test.ts`.
- No navegador em `375px`, como cliente: etapas, voltar, horários de 30/12 e tela de confirmação. A reserva final foi recusada pelo limite de 1 por profissional, porque a conta já tinha um horário com quem atende.
- Telas do profissional conferidas pelo HTML renderizado em sessão separada, não visualmente.
- Não conferido: app no aparelho ou emulador.
