---
task_id: TASK-019
title: Open quote request planning
status: done
phase: PHASE-001D
depends_on:
  - TASK-015
  - TASK-016
requirements:
  - DEP-DOCS-001
  - FR-REQUEST-007
  - FR-REQUEST-009
  - FR-SUBSCRIPTION-004
implementation_status: completed
branch_suggestion: docs/TASK-019-open-quote-request-planning
---

# TASK-019 — Open quote request planning

## Objetivo

Documentar o pedido aberto de orçamento por categoria, a privacidade progressiva e a prioridade temporal de 6 horas para profissionais com `professional_plus` ativo.

## Contexto

O fluxo original de `TASK-009` envia a solicitação a um único fornecedor, e `FR-REQUEST-007` deixava múltiplos fornecedores como `R1+`. A decisão de produto aprovada cria um segundo modo: o cliente abre um pedido por categoria, elegíveis recebem a oportunidade por ondas e o cliente escolhe um orçamento.

## Dependências

- [TASK-009](TASK-009-on-demand-quotes.md): modo direto e fundação de quotes.
- [TASK-013](TASK-013-subscriptions-entitlements.md): plano `professional_plus` e entitlements.
- [BRAND.md](../BRAND.md) e [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): regras de experiência e privacidade.

## Escopo

- Atualizar PRD, schema, arquitetura, design system e decisão arquitetural.
- Definir matching por categoria, ondas, privacidade, contato pós-aceite e 48 horas.
- Criar `TASK-017` e `TASK-018` e atualizar dependências/aceite de release.
- Registrar termos da oferta do `professional_plus` sem alterar o MVP para cobrança automática.

## Não escopo

- Implementar matching, notificações, endpoints ou interfaces agora.
- Criar chat interno, leilão público, ranking pago de propostas ou exclusividade de leads.
- Alterar a regra de pagamento direto ou a ausência de anúncios.

## Passos de documentação

1. - [x] `PLAN-19-01` — Registrar requisitos, jornadas, estados e critérios no PRD.
2. - [x] `PLAN-19-02` — Atualizar modelo de dados, convites, preferências e invariantes.
3. - [x] `PLAN-19-03` — Registrar fan-out, ondas, privacidade e contato na arquitetura e ADR 0006.
4. - [x] `PLAN-19-04` — Adicionar regras de UI/acessibilidade ao design system.
5. - [x] `PLAN-19-05` — Criar `TASK-017` e `TASK-018`, sincronizar índice/roadmap e atualizar release.
6. - [x] `PLAN-19-06` — Validar links, requisitos, status, dependências e diff; concluir com evidências.

## Critérios de aceite

- [x] `AC-01` — O pedido aberto, seus estados, elegibilidade, 48h e privacidade estão documentados sem ambiguidade.
- [x] `AC-02` — A prioridade do `professional_plus` é apenas temporal e transparente, sem ranking pago.
- [x] `AC-03` — Schema suporta múltiplos negócios, convites, orçamentos e um único aceite.
- [x] `AC-04` — Contato e dados completos só são liberados após a escolha; mídia inicial permanece protegida.
- [x] `AC-05` — Tasks, dependências, release, roadmap e critérios estão sincronizados e validados.

## Comandos de validação planejados

- Verificador de links relativos e trailing whitespace.
- Checagem de IDs, frontmatter, dependências e passos.
- `git diff --check` e `git status --short`.

## Progress log

- `2026-12-14` — Task criada em `in_progress` após definição das regras de pedido aberto, janela de 48h e prioridade temporal.
- `2026-12-14` — PRD recebeu `FR-REQUEST-007`–`013`, `FR-CONTACT-005`, benefícios do `professional_plus`, jornada, estados, eventos de notificação, riscos, `BR-OPPORTUNITY-001`–`003` e `AC-MVP-028`–`030`.
- `2026-12-14` — Schema recebeu request mode, projeções inicial/protegida, invitations/histórico, quotes por negócio, preferências por categoria e `quote_lead_early_access_minutes`.
- `2026-12-14` — ADR 0006, arquitetura, design system, tasks 017/018, dependências, README/AGENTS, roadmap e changelog foram atualizados.
- `2026-12-14` — Validação automática encontrou 38 Markdown, 3 SVGs e 19 tasks, sem links quebrados, IDs duplicados, steps inválidos ou trailing whitespace; `git diff --check` passou sem erros.

## Evidências de conclusão

- Requisitos e regras estão documentados no `PRD.md` e no modelo de dados em `DATABASE_SCHEMA.md`.
- A decisão durável está em `docs/adr/0006-open-category-quote-distribution.md`; arquitetura e design system têm os fluxos, ondas e projeções.
- `TASK-017` cobre pedido aberto/matching/quotes/privacidade e `TASK-018` cobre prioridade temporal; `TASK-014` inclui ambas e `AC-MVP-028`–`030`.
- Verificação final passou sem erros; nenhum runtime foi implementado.
