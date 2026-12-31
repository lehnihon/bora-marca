---
task_id: TASK-054
title: simpler-appointment-flow
status: done
phase: PHASE-001Z
depends_on:
  - TASK-053
requirements:
  - FR-BOOKING-017
  - FR-PAYMENT-004
  - FR-TRACKING-002
implementation_status: completed
branch_suggestion: feature/TASK-054-simpler-appointment-flow
---

# TASK-054 — Simpler appointment flow

## Objetivo

Simplificar a agenda e o detalhe do horário no app e no web.

## Contexto

Pedido do usuário em 2026-12-31, depois de usar a agenda do profissional.

## Dependências

- [TASK-053](TASK-053-business-map-pin.md): trabalho anterior do mesmo fluxo.

## Escopo

- Filtro da agenda em um painel, aberto por um ícone com contador.
- Ações do horário em uma lista única; consentimento de localização mostrado ao tocar em compartilhar.
- Concluir declara o pagamento recebido por quem atende; sai a declaração separada no horário.
- “Em atendimento” não vira “Aguardando atualização”; a lista recarrega ao voltar.
- Sai o link de voltar duplicado no rodapé do web.

## Não escopo

- Pagamento em orçamentos e pedidos; registro de ausência, que continua como está.

## Passos de implementação

1. - [x] `STEP-01` — API: baixa com pagamento e situação em atendimento.
2. - [x] `STEP-02` — App e web: lista de ações, consentimento e painel de filtro.
3. - [x] `STEP-03` — Conferência no navegador e no simulador.
4. - [x] `STEP-04` — `make validate`.

## Critérios de aceite

- [x] `AC-01` — Concluir grava `reported_paid` por quem atende, sem verificação.
- [x] `AC-02` — Horário em atendimento depois do fim não aparece como aguardando atualização.
- [x] `AC-03` — A posição só é pedida depois do aceite do texto de consentimento.
- [x] `AC-04` — Filtro e ações conferidos no navegador e no app.

## Progress log

- `2026-12-31` — API, app e web implementados; testes de app, web e agendamento passam.
- `2026-12-31` — Navegador: painel de filtro, lista de ações, iniciar e concluir um horário de teste (pagamento declarado por quem atende). iOS no simulador: lista de ações, confirmação de localização, painel de filtro e seletor dentro dele.

## Evidências de conclusão

- `2026-12-31` — `make validate` passou (API 501, app 178, web 148 testes) e `make test-queue` passou (13). Conferência no navegador e no simulador iOS. Não conferido em Android nem em aparelho.
