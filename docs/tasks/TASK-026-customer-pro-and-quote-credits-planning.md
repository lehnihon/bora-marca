---
task_id: TASK-026
title: Customer Pro plan and quote credits planning
status: done
phase: PHASE-001G
depends_on:
  - TASK-025
requirements:
  - DEP-DOCS-001
  - FR-REQUEST-014
  - FR-REQUEST-015
  - FR-SUBSCRIPTION-005
  - FR-GAMIFICATION-005
  - AC-MVP-039
implementation_status: completed
branch_suggestion: docs/TASK-026-customer-pro-and-quote-credits-planning
---

# TASK-026 — Customer Pro plan and quote credits planning

## Objetivo

Documentar o plano `customer_pro` (“Cliente Pro”), os créditos permanentes e a cota mensal de cotações, o contador visual no app e a remoção de cupons, benefícios de parceiros e acesso antecipado a novas vagas do MVP.

## Contexto

A monetização ocorre apenas por planos; pagamentos de contratações seguem externos entre cliente e profissional. Todo usuário começa em `free`. O cliente recebe 1 crédito inicial de cotação, uma única vez, e ganha +1 crédito permanente a cada novo nível, sem substituição. O `customer_pro` adiciona uma cota mensal de 5 cotações por período renovado, não acumulável, e um selo “Cliente Pro” no perfil do cliente. Cupons, benefícios de parceiros, `benefit_campaigns`/`benefit_redemptions` e alertas/acesso antecipado a novas vagas saem do MVP.

## Dependências

- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): base documental de planos, mídia, perfil e booking.

## Escopo

- Renomear `customer_club` para `customer_pro` e atualizar seeds, requisitos, tarefas e documentos.
- Definir créditos de cotação: 1 inicial permanente, +1 permanente por nível, cota mensal de 5 no `customer_pro`.
- Definir consumo, ordem de consumo, expiração, renovação, idempotência, contador e barra visual `5/5`.
- Remover cupons, campanhas/resgates de parceiros, eventos analíticos relacionados e early access/alertas de novas vagas.
- Criar ADR 0012, TASK-027 de implementação e reconciliar as tasks existentes.

## Não escopo

- Implementar código, migrations, telas ou contador neste momento documental.
- Criar cobrança automática de assinatura (`FR-SUBSCRIPTION-008`, `R1+`).
- Criar cupons, cashback, descontos de parceiros, prioridade de agenda ou ranking pago.
- Permitir que créditos de cotação sejam vendidos, transferidos, convertidos em dinheiro ou usados como pagamento.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.4, 9.11, 9.13, 10, 12.2/12.3, 14, 16, 17, 18 e 19: requisitos, regras, eventos, planos, riscos e aceite.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.6, 4.11, 4.12, 5, 7, 8, 9, 10 e rastreabilidade: créditos, níveis, planos e remoção de campanhas de parceiros.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5 e 10: módulos de planos, pedidos e créditos.
- [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seções 6.8–6.10 e 9: selo Cliente Pro, contador, barra `5/5` e estados de cota esgotada.
- [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md): decisão durável.
- [TASK-027](TASK-027-quote-credit-quota-and-counter.md): implementação futura dos créditos e do contador.
- [ROADMAP](../ROADMAP.md), fase `PHASE-001G`: planejamento documental.

## Passos de documentação

1. - [x] `PLAN-26-01` — Atualizar PRD com `customer_pro`, créditos de cotação, cota mensal 5, selo, contador e remoção de cupons/benefícios/early access.
2. - [x] `PLAN-26-02` — Atualizar schema com `quote_credit_grants`/`quote_credit_consumptions`, `levels.quote_credit_bonus`, `monthly_quote_quota = 5` e remoção de `benefit_campaigns`/`benefit_redemptions`.
3. - [x] `PLAN-26-03` — Criar ADR 0012 e atualizar arquitetura, design system, marca, README/AGENTS e changelog.
4. - [x] `PLAN-26-04` — Criar TASK-027 e reconciliar tasks 009/011/013/014/017, índice de tasks e roadmap.
5. - [x] `PLAN-26-05` — Validar links, IDs, frontmatter, dependências, steps, whitespace, XML e diff; registrar evidências.

## Critérios de aceite

- [x] `AC-01` — `customer_pro` substitui `customer_club`; free tem 1 crédito permanente inicial; cada nível adiciona +1 permanente; `customer_pro` adiciona 5 mensais não acumuláveis por período renovado.
- [x] `AC-02` — Consumo é 1 crédito por `service_request` (direto ou aberto), com ordem mensal→permanente, idempotência, concorrência, expiração, sem reembolso padrão e sem efeito no ranking.
- [x] `AC-03` — Selo “Cliente Pro” fica somente no perfil do cliente, sem “verificado”, garantia de pagamento ou exposição a profissionais antes do aceite; UI documenta barra e contador acessíveis.
- [x] `AC-04` — Cupons, parceiros, `benefit_campaigns`/`benefit_redemptions`, `gamification.benefit_unlocked`/`benefit_redeemed` e early access/alertas de novas vagas são removidos do MVP e das referências.
- [x] `AC-05` — Documentos, ADR, tasks, índice, roadmap e changelog reconciliados e validação sem erros.

## Arquivos e módulos esperados

- `PRD.md`, `DATABASE_SCHEMA.md`, `ARCHITECTURE.md`, `README.md`, `AGENTS.md`.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, `docs/adr/0012-customer-pro-plan-and-quote-credits.md`.
- `docs/tasks/README.md`, `TASK-026`, `TASK-027` e tasks afetadas.

## Comandos de validação planejados

- Validador documental Python: links relativos, IDs duplicados, frontmatter, dependências, steps e trailing whitespace.
- Validação XML dos SVGs.
- `git diff --check && git status --short`.

## Riscos e decisões

- **Interpretação de cota:** a cota mensal do `customer_pro` é 5 por período, não acumulável; créditos permanentes são saldo separado.
- **Abuso:** consumo atômico, idempotência, limite mensal e ausência de rollover evitam acúmulo e spam.
- **Privacidade:** selo de plano não é verificação, não garante pagamento e não aparece a profissionais antes do aceite.
- **Remoção ampla:** cupons/parceiros e early access ainda aparecem em documentos e tasks antigas; a remoção deve ser completa e rastreada, sem reutilizar IDs removidos.

## Progress log

- `2026-12-14` — Task criada em `in_progress` para registrar as decisões aprovadas de `customer_pro`, créditos de cotação e remoção de cupons/benefícios/early access.
- `2026-12-14` — PRD/schema/arquitetura/design/marca/README/AGENTS/roadmap/changelog/ADR 0012 e tasks 009/011/013/014/017/027 reconciliados com `customer_pro`, créditos, cota mensal 5 e remoções.
- `2026-12-14` — Validação documental final sem links quebrados, IDs duplicados, steps inválidos ou trailing whitespace; `git diff --check` e `git status --short` sem runtime adicionado.

- `2026-12-14` — Modelo de créditos de cotação (5/mês separado) foi superado pelo ADR 0013 e por `TASK-028`: saldo único de ação com recarga +3/mês paga e teto 5; rename/remoção de cupons/benefícios/early access permanecem válidos.

## Evidências de conclusão

- [PRD.md](../../PRD.md), [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), [ARCHITECTURE.md](../../ARCHITECTURE.md), [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), [docs/BRAND.md](../BRAND.md), [README.md](../../README.md) e [AGENTS.md](../../AGENTS.md) atualizados.
- [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md) registra a decisão; [TASK-027](TASK-027-quote-credit-quota-and-counter.md) criada e tasks 009/011/013/014/017 reconciliadas.
- Nenhum runtime, migration física, código ou cobrança foi implementado; validação final registrada no fechamento.
