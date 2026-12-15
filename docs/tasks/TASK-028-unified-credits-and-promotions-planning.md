---
task_id: TASK-028
title: Unified credits and professional promotions planning
status: done
phase: PHASE-001H
depends_on:
  - TASK-026
requirements:
  - DEP-DOCS-001
  - FR-REQUEST-014
  - FR-REQUEST-015
  - FR-SUBSCRIPTION-004
  - FR-SUBSCRIPTION-005
  - FR-PROMOTION-001
  - FR-PROMOTION-002
  - FR-PROMOTION-003
  - FR-PROMOTION-004
  - FR-PROMOTION-005
  - FR-PROMOTION-006
  - FR-PROMOTION-007
  - FR-PROMOTION-008
  - AC-MVP-039
  - AC-MVP-040
implementation_status: completed
branch_suggestion: docs/TASK-028-unified-credits-and-promotions-planning
---

# TASK-028 — Unified credits and professional promotions planning

## Objetivo

Unificar cotações e promoções em um único saldo de créditos por usuário, com teto de 5 e recarga mensal de +3 nos planos pagos, e documentar promoções de profissionais na home pública.

## Contexto

O saldo único simplifica a experiência e o modelo: todo usuário recebe 1 crédito inicial e +1 permanente por nível (2–4), sem cota mensal no `free`; qualquer plano pago adiciona uma única recarga mensal de +3 por usuário/período, sem acúmulo acima de 5. Os créditos não expiram individualmente enquanto a conta estiver ativa. Cada crédito é consumido por uma ação: enviar `service_request` direto/aberto ou publicar uma promoção.

Profissionais com perfil `claimed`/aprovado publicam promoções de serviço ativo, produto ativo ou promoção customizada, sem aprovação prévia e sem push. Promoções ativas aparecem na home pública de clientes com o mesmo tratamento para perfis pagos e gratuitos, sem posicionamento pago. Promoções de perfil gratuito podem aparecer como card/detalhe público, mas o perfil completo, catálogo e contato continuam exigindo login.

## Dependências

- [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md): plano `customer_pro`, créditos de cotação e remoção de cupons/benefícios/early access.

## Escopo

- Criar ADR 0013, que substitui o modelo de créditos do ADR 0012.
- Unificar `credit_grants`/`credit_consumptions` para ações `quote_request` e `promotion_publish`.
- Definir saldo único por usuário, teto 5, ausência de expiração individual, recarga +3/mês em plano pago e créditos do `professional_plus` no titular da concessão.
- Definir `promotion_posts` com serviço, produto ou promoção customizada, duração 7/30 dias, limite de 5 promoções ativas por perfil, publicação sem aprovação e moderação posterior.
- Definir home pública de promoções, sem diferença paga/gratuita, sem boost pago, sem push e com exceção de visibilidade para cards de perfil gratuito.
- Reconciliar PRD, schema, arquitetura, design system, README/AGENTS, roadmap, changelog, tasks 011/013/014/026/027/029 e índice.

## Não escopo

- Implementar código, migrations, telas ou home neste momento documental.
- Criar publicidade de terceiros, leilão, posicionamento pago, push de promoção ou aprovação prévia.
- Criar cupons, códigos promocionais, checkout, pagamento pela plataforma ou vantagem de ranking por plano.
- Implementar cobrança automática de assinatura (`FR-SUBSCRIPTION-008`, `R1+`).

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 4, 8, 9.4, 9.13, 9.18, 10, 12.2/12.3, 14, 16, 17, 18 e 19: créditos unificados, promoções, home pública, riscos e aceite.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.6, 4.11, 4.12, 4.14, 5, 7, 8, 9, 10 e rastreabilidade: `credit_grants`, `credit_consumptions`, `promotion_posts`, `promotion_reports`, planos e níveis.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5, 10 e 14: módulos `credits`/`promotions`, home pública, transações e testes.
- [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seções 6.10, 6.11 e 9: saldo único, barra, promoções e acessibilidade.
- [docs/BRAND.md](../BRAND.md) e [docs/brand/README.md](../brand/README.md): conteúdo real e sem publicidade/patrocínio.
- [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): decisão durável.
- [TASK-029](TASK-029-professional-promotions-and-public-home.md): implementação futura.
- [ROADMAP](../ROADMAP.md), fase `PHASE-001H`: planejamento documental.

## Passos de documentação

1. - [x] `PLAN-28-01` — Registrar ADR 0013 e marcar ADR 0012 como `Superseded`.
2. - [x] `PLAN-28-02` — Atualizar PRD com crédito único, +3/mês, teto 5, promoções profissionais e home pública.
3. - [x] `PLAN-28-03` — Atualizar schema com créditos genéricos, `promotion_posts`, `promotion_reports`, features e testes.
4. - [x] `PLAN-28-04` — Atualizar arquitetura, design system, marca, README/AGENTS e changelog.
5. - [x] `PLAN-28-05` — Criar/atualizar tasks 011/013/014/026/027/029, índice e roadmap; validar e registrar evidências.

## Critérios de aceite

- [x] `AC-01` — Um único saldo por usuário, teto 5, sem expiração individual: free 1 inicial +1 permanente por nível (2–4); plano pago adiciona +3/mês-calendário enquanto ativo, no máximo uma recarga por usuário/período mesmo com os dois planos.
- [x] `AC-02` — Consumo de 1 crédito por `service_request` direto/aberto ou promoção publicada, atômico/idempotente, sem devolução padrão, sem efeito em ranking e com contador/barra único no app.
- [x] `AC-03` — Promoção profissional pode ser serviço ativo, produto ativo ou customizada com categoria, publica sem aprovação prévia, sem push, dura 7 dias por padrão/até 30, consome 1 crédito e respeita o limite de 5 promoções ativas por perfil.
- [x] `AC-04` — Home pública de clientes exibe promoções ativas de perfis pagos e gratuitos com o mesmo tratamento e posição, sem patrocínio/boost pago; `unclaimed`/suspensos/expirados não entram; promoção de perfil gratuito tem card público, mas perfil completo/catálogo/contato exigem login.
- [x] `AC-05` — PRD, schema, ADR 0013, arquitetura, design, marca, README/AGENTS, changelog, tasks, índice e roadmap reconciliados; validação sem links quebrados, IDs duplicados, steps inválidos ou trailing whitespace.

## Arquivos e módulos esperados

- `PRD.md`, `DATABASE_SCHEMA.md`, `ARCHITECTURE.md`, `README.md`, `AGENTS.md`.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, `docs/adr/0012-*`, `docs/adr/0013-*`.
- `docs/tasks/README.md`, `TASK-028`, `TASK-029` e tasks 011/013/014/026/027.

## Comandos de validação planejados

- Validador documental Python: links relativos, IDs duplicados, frontmatter, dependências, steps, whitespace e XML dos SVGs.
- `git diff --check && git status --short`.

## Riscos e decisões

- **Teto 5:** créditos que excedam o teto não são adicionados nem ficam pendentes; não há saldo acima de 5 nem expiração individual.
- **Recarga +3:** `customer_pro` e `professional_plus` não somam; havendo ao menos um plano pago ativo, ocorre uma recarga por usuário/mês-calendário UTC, limitada ao teto.
- **Titularidade:** créditos ficam no `user_id` titular da concessão; promoções só podem ser publicadas em negócio onde ele tenha membership autorizado.
- **Publicidade:** promoções são conteúdo próprio identificado na home, sem terceiros, leilão ou boost pago; não é publicidade de terceiros.
- **Visibilidade:** card público de promoção de perfil gratuito não libera perfil completo/catálogo/contato sem login.
- **Moderação:** sem aprovação prévia, mas com denúncia, pausa/remoção administrativa e auditoria; conteúdo abusivo não pode permanecer após denúncia procedente.

## Progress log

- `2026-12-14` — Task criada em `in_progress` para registrar saldo único de créditos (+3/mês pago, teto 5) e promoções profissionais na home pública.
- `2026-12-14` — PRD/schema/arquitetura/design/marca/README/AGENTS/roadmap/changelog/ADR 0013 e tasks 009/011/013/014/026/027/029 reconciliados; ADR 0012 marcado `Superseded`.
- `2026-12-14` — Validação documental passou sem links quebrados, IDs duplicados, steps inválidos ou trailing whitespace: 55 Markdown, 29 tasks e 3 SVGs; `git diff --check` e `git status --short` sem runtime adicionado.

## Evidências de conclusão

- [PRD.md](../../PRD.md), [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), [ARCHITECTURE.md](../../ARCHITECTURE.md), [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), [docs/BRAND.md](../BRAND.md), [README.md](../../README.md) e [AGENTS.md](../../AGENTS.md) atualizados com saldo único, recarga +3/mês, teto 5 e promoções profissionais.
- [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md) registrado; [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md) está `Superseded`; [TASK-027](TASK-027-quote-credit-quota-and-counter.md) atualizada para créditos unificados e [TASK-029](TASK-029-professional-promotions-and-public-home.md) criada.
- Tasks 009/011/013/014/026/027/029, índice, roadmap e changelog reconciliados; validação final sem erros; nenhum runtime implementado.
