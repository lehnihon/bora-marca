---
task_id: TASK-052
title: professional-screens-reorganization
status: done
phase: PHASE-001Y
depends_on:
  - TASK-051
requirements:
  - FR-BOOKING-009
  - FR-NOTIFICATION-009
implementation_status: done
branch_suggestion: feature/TASK-052-professional-screens
---

# TASK-052 — Professional screens reorganization

## Objetivo

Reorganizar as telas de quem atende no app e no web, sem mudança de API ou de banco.

## Contexto

Pedido do usuário após testar o ambiente local em 2026-12-31: entrada direta no negócio padrão, menu com Promoções, configurações e agenda menos carregadas e dados de teste para a agenda.

## Dependências

- [TASK-051](TASK-051-home-promotions-and-location-access.md): promoções já existentes.

## Escopo

- Negócio padrão com troca rápida; menu Hoje, Promoções, Agenda, Catálogo e Negócio.
- Início com últimas propostas; cartão de proposta reorganizado.
- Listagens com botão flutuante (promoções, catálogo, equipe) e formulários em telas próprias.
- Tela Negócio em listas, com troca da logo no próprio avatar.
- Agenda com filtro avançado.
- Web: menu do profissional igual em todas as páginas.
- Seed de horários e propostas fictícios.

## Não escopo

- Mudança de contrato, API ou schema; publicidade, pagamento ou outros guardrails do AGENTS.md.

## Passos de implementação

1. - [x] `STEP-01` — App: negócio padrão, menu e Início.
2. - [x] `STEP-02` — App: promoções, propostas e botão flutuante.
3. - [x] `STEP-03` — App: tela Negócio e agenda.
4. - [x] `STEP-04` — Web: mesmas mudanças e correção do menu.
5. - [x] `STEP-05` — Seed de horários e propostas.
6. - [x] `STEP-06` — Testes, `make validate` e conferência visual.

## Critérios de aceite

- [x] `AC-01` — Profissional com negócios entra no Início do negócio padrão e troca pelo nome.
- [x] `AC-02` — Menu com as cinco abas descritas; no web, igual em todas as páginas do profissional.
- [x] `AC-03` — Testes e `make validate` passam.
- [x] `AC-04` — Telas conferidas no web em largura de celular e no app.

## Progress log

- `2026-12-31` — Task criada com o plano aprovado pelo usuário; implementação iniciada.
- `2026-12-31` — App, web e seed concluídos e conferidos.

## Evidências de conclusão

- `make validate` passou (174 testes no app; 145 no web).
- `make db-seed` rodado duas vezes sem duplicar.
- Web conferido em 375×812 como profissional de teste: Hoje, Negócio, Promoções, Nova promoção, Agenda, Propostas, Dados, Alertas e troca de negócio.
- App conferido no emulador Android (Pixel 3a, API 33): Hoje, Promoções, Negócio, Agenda, Catálogo, Propostas e troca de negócio. Não conferido em aparelho real nem no iOS.
