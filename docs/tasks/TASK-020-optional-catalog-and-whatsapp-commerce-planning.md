---
task_id: TASK-020
title: Optional catalog and WhatsApp commerce planning
status: done
phase: PHASE-001E
depends_on:
  - TASK-019
requirements:
  - DEP-DOCS-001
  - FR-CATALOG-010
  - FR-CATALOG-011
  - FR-CONTACT-006
  - FR-ORDER-009
implementation_status: completed
branch_suggestion: docs/TASK-020-optional-catalog-and-whatsapp-commerce-planning
---

# TASK-020 — Optional catalog and WhatsApp commerce planning

## Objetivo

Documentar catálogo opcional para profissionais sem itens, preços de referência flexíveis e carrinho com finalização principal por WhatsApp, mantendo pedido interno opcional quando o total for calculável.

## Contexto

O modelo original exigia item ativo para contratar e preço numérico em serviços agendados/produtos. A decisão aprovada permite perfil profissional sem catálogo, orçamento por categorias declaradas e contato direto por WhatsApp. O carrinho passa a montar uma mensagem com itens e preços conhecidos; não confirma pedido sozinho.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): catálogo, categorias e preço.
- [TASK-008](TASK-008-scheduled-bookings.md): agendamento e snapshot de preço.
- [TASK-010](TASK-010-product-orders.md): carrinho e pedidos.
- [TASK-017](TASK-017-open-category-quote-requests.md): matching sem catálogo.
- [TASK-019](TASK-019-open-quote-request-planning.md): pedido aberto e categorias.

## Escopo

- Definir catálogo opcional e categorias públicas de orçamento.
- Adicionar `fixed`, `from`, `range` e `on_request` como preços de referência.
- Atualizar agendamento para preço opcional sem impacto no pagamento.
- Definir carrinho WhatsApp-first e pedido interno condicional.
- Criar ADR 0007 e atualizar PRD, schema, arquitetura, design, tasks e release.

## Não escopo

- Implementar runtime, endpoints, telas, migrations ou integrações.
- Processar pagamento, reservar estoque por mensagem externa ou considerar WhatsApp como pedido confirmado.
- Criar chat interno, catálogo fictício ou ranking pago.

## Passos de documentação

1. - [x] `CATALOG-20-01` — Atualizar requisitos, regras, jornadas e critérios de preço/catálogo/carrinho no PRD.
2. - [x] `CATALOG-20-02` — Reconciliar `business_quote_categories`, preços `fixed/from/range/on_request`, snapshots e pedidos no schema.
3. - [x] `CATALOG-20-03` — Atualizar arquitetura, matching sem catálogo e fluxo WhatsApp-first.
4. - [x] `CATALOG-20-04` — Criar ADR 0007 e regras de UI para perfil sem catálogo, preços e carrinho.
5. - [x] `CATALOG-20-05` — Atualizar tasks 005/008/010/014/017, índice, roadmap, README, AGENTS e changelog.
6. - [x] `CATALOG-20-06` — Validar links, IDs, estados, dependências e diff; concluir com evidências.

## Arquivos e módulos esperados

- `PRD.md`, `DATABASE_SCHEMA.md` e `ARCHITECTURE.md`.
- `docs/adr/0007-optional-catalog-and-whatsapp-commerce.md`.
- `docs/DESIGN_SYSTEM.md`.
- Tasks de catálogo, booking, orders, open requests, release, índice e roadmap.

## Critérios de aceite

- [x] `AC-01` — Perfil sem catálogo pode existir, receber orçamento por categoria e contato WhatsApp sem contratar agenda/produto internamente.
- [x] `AC-02` — Preços fixo/from/range/on_request são referência, sem bloquear agendamento ou significar pagamento processado.
- [x] `AC-03` — Carrinho WhatsApp inclui itens/opções/quantidades e preços somente quando conhecidos; não cria pedido, reserva, review ou pontos.
- [x] `AC-04` — Pedido interno é oferecido apenas quando há preço efetivo e total calculável, preservando estados, snapshots e avaliação.
- [x] `AC-05` — Tasks, roadmap e critérios refletem a mudança sem declarar runtime implementado.

## Comandos de validação planejados

- Verificador de links relativos e trailing whitespace.
- Checagem de IDs, frontmatter, dependências e passos.
- `git diff --check` e `git status --short`.

## Progress log

- `2026-12-14` — Task criada em `in_progress` após aprovação do catálogo opcional, preço de referência e carrinho WhatsApp-first.
- `2026-12-14` — PRD recebeu `FR-CATALOG-010`/`011`, `FR-BOOKING-014`, `FR-CONTACT-006`, `FR-ORDER-009`/`010`, `BR-CATALOG-001`, `BR-PRICE-001`, `BR-CART-001` e `AC-MVP-031`–`033`.
- `2026-12-14` — Schema recebeu `business_quote_categories`, preços `fixed`/`from`/`range`/`on_request`, snapshots de faixa/nota, matching sem catálogo e regras de handoff/pedido interno.
- `2026-12-14` — ADR 0007, arquitetura, design system e tasks 005/008/009/010/014/017 foram reconciliados.
- `2026-12-14` — Validação encontrou 40 Markdown, 3 SVGs e 20 tasks, sem links quebrados, IDs duplicados, steps inválidos ou trailing whitespace; `git diff --check` passou.

## Evidências de conclusão

- Regras de catálogo opcional, preço de referência e carrinho WhatsApp estão no `PRD.md`, `DATABASE_SCHEMA.md`, `ARCHITECTURE.md` e `DESIGN_SYSTEM.md`.
- [ADR 0007](../adr/0007-optional-catalog-and-whatsapp-commerce.md) registra as decisões e consequências.
- Tasks 005/008/009/010/014/017 refletem as dependências e critérios; `TASK-014` cobre `AC-MVP-031`–`033`.
- Verificação final passou sem erros; nenhum runtime foi implementado.
