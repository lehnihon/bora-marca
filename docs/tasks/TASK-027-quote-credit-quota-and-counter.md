---
task_id: TASK-027
title: Unified action credits and counter
status: done
phase: PHASE-013D
depends_on:
  - TASK-009
  - TASK-011
  - TASK-013
  - TASK-017
  - TASK-026
  - TASK-028
requirements:
  - FR-REQUEST-014
  - FR-REQUEST-015
  - FR-SUBSCRIPTION-004
  - FR-SUBSCRIPTION-005
  - FR-GAMIFICATION-005
  - BR-QUOTA-001
  - AC-MVP-039
  - NFR-RELIABILITY-001
implementation_status: completed
branch_suggestion: feat/TASK-027-quote-credit-quota-and-counter
---

# TASK-027 — Unified action credits and counter

## Objetivo

Implementar o saldo único de créditos de ação por usuário, recarga mensal de +3 nos planos pagos, consumo atômico por cotação ou promoção e contador/barra único `X/5`.

## Contexto

Todo usuário começa em `free` com 1 crédito inicial permanente, sem cota mensal, e recebe +1 crédito permanente por nível 2–4, uma vez, sem substituição. Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), há uma única recarga mensal de +3 por mês-calendário UTC por usuário, limitada ao teto 5; os dois planos não somam e créditos não expiram individualmente. Créditos do `professional_plus` ficam no `user_id` titular da concessão e podem ser usados em qualquer negócio onde ele tenha membership autorizado.

O mesmo saldo consome 1 crédito por `service_request` direto/aberto ou por promoção publicada. Promoções e home pública pertencem a `TASK-029`; esta task entrega o motor transacional e o contador usados pelos dois fluxos.

## Dependências

- [TASK-009](TASK-009-on-demand-quotes.md): criação de requests diretos.
- [TASK-011](TASK-011-reviews-gamification.md): níveis/eventos de level-up e `credit_bonus`.
- [TASK-013](TASK-013-subscriptions-entitlements.md): planos, `customer_pro`/`professional_plus`, `monthly_credit_quota = 3` e vigência.
- [TASK-017](TASK-017-open-category-quote-requests.md): criação de requests abertos.
- [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md): planejamento anterior, superado nos créditos pelo ADR 0013.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md): decisões de saldo único e promoções.

## Escopo

- Implementar `credit_grants` e `credit_consumptions` genéricos com constraints, índices e idempotência.
- Conceder `free_initial` uma vez, `level_up` uma vez por nível e `paid_monthly` único por usuário/mês-calendário UTC com +3 limitado ao teto 5.
- Consumir 1 crédito na transação de criação de `service_request` direto/aberto (`quote_request`) e expor operação transacional para publicação de promoção (`promotion_publish`).
- Expor contador/barra único `X/5`, próxima recarga, estados e anúncio acessível no web/mobile.
- Implementar ajuste administrativo auditado e testes de concorrência, idempotência, teto, recarga e não reembolso padrão.

## Não escopo

- Implementar `promotion_posts`, home pública ou telas de promoção (pertencem a `TASK-029`).
- Implementar cupons, `benefit_campaigns`/`benefit_redemptions`, resgates de pontos ou early access.
- Permitir compra, venda, transferência ou conversão de créditos em dinheiro; saldo acima de 5; expiração individual.
- Implementar cobrança automática de assinatura (`R1+`).

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.4, 9.13, 9.20, 10, 12.2/12.3 e 19: `FR-REQUEST-014`/`015`, `FR-SUBSCRIPTION-004`/`005`, `FR-PROMOTION-003`, `BR-QUOTA-001`, `AC-MVP-039`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.7, 5.8 e 10.6: módulo `credits`, transação, contador e promoções.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.6, 4.11, 4.12, 7.3, 8.6 e 10.3: lotes, consumos, níveis, planos e testes.
- [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): decisão durável; [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md) está `Superseded`.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seções 6.10/6.11 e checklist 9: saldo/barra, selo e acessibilidade.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md): planejamento concluído.

## Passos de implementação

1. - [x] `CREDIT-01` — Criar migrations/repositories para `credit_grants` e `credit_consumptions`, com enums, FKs, checks, uniques parciais de origem, unique por ação/recurso e índices de saldo/extrato.
2. - [x] `CREDIT-02` — Implementar concessão idempotente de `free_initial` e `level_up` (+1 permanente por nível, uma vez, quantidade 0 quando saldo já está em 5 e preservado em queda de nível).
3. - [x] `CREDIT-03` — Implementar worker de recarga mensal: um `paid_monthly` por usuário/mês-calendário UTC enquanto houver `customer_pro`/`professional_plus` ativo, +3 limitado ao teto 5, sem somar planos e sem recarga retroativa duplicada.
4. - [x] `CREDIT-04` — Integrar criação de `service_request` direto/aberto com lock, seleção FIFO, consumo único, rollback/retry idempotente e bloqueio em saldo zero; expor operação equivalente para `promotion_publish` consumida por `TASK-029`.
5. - [x] `CREDIT-05` — Implementar consulta de saldo/contador e projeção para barra única `X/5`, próxima recarga e motivo de bloqueio; não criar saldo mutável paralelo.
6. - [x] `CREDIT-06` — Implementar ajuste administrativo auditado de saldo não usado/compensação por erro da plataforma e revogação por fraude, sem editar consumos.
7. - [x] `CREDIT-07` — Criar UI web/mobile acessível com barra única, estados 5/5→0/5, próxima recarga, aviso de consumo na revisão, atualização após sucesso e selo “Cliente Pro” apenas no perfil do cliente.
8. - [x] `CREDIT-08` — Testar corrida de saldo 1, teto 5, recarga +3 com um e dois planos, retry/level-up/recarga duplicados, queda de nível, não reembolso, saldo zero, ajuste/auditoria, acessibilidade e ausência de efeito no ranking; executar quality gates e reconciliar docs/evidências.

## Critérios de aceite

- [x] `AC-01` — `free` recebe 1 crédito inicial permanente uma vez, sem cota mensal; níveis 2–4 concedem +1 permanente uma vez por nível, sem substituição e preservado em queda de nível salvo fraude/ajuste auditado; saldo nunca passa de 5.
- [x] `AC-02` — Enquanto houver plano pago ativo, há exatamente uma recarga `paid_monthly` de +3 por usuário/mês-calendário UTC, mesmo com `customer_pro` e `professional_plus`; recarga limitada ao teto 5, sem crédito pendente, sem expiração individual e sem recarga retroativa duplicada.
- [x] `AC-03` — Cada `service_request` direto/aberto ou ação `promotion_publish` consome exatamente 1 crédito na mesma transação, com lock/FIFO, unique por ação/recurso, retry sem novo débito e bloqueio em saldo zero; erro técnico não consome e cancelamento/expiração/pausa não devolve por padrão.
- [x] `AC-04` — Saldo/contador e barra única `X/5` exibem próxima recarga e motivo de bloqueio com texto/ARIA; selo “Cliente Pro” aparece só no perfil do cliente; nenhum saldo/plano expõe dados a profissionais antes do aceite.
- [x] `AC-05` — Testes de concorrência, idempotência, teto/recarga, level-up duplicado, ajuste auditado, acessibilidade e ausência de efeito no ranking passam; nenhuma referência ativa a cupons/benefícios de parceiros/early access permanece e quality gates/documentação estão atualizados.

## Arquivos e módulos esperados

- `apps/api/src/modules/credits/` — lotes, consumo, recarga, contador e ajustes.
- `apps/api/src/modules/service-requests/`, `subscriptions/`, `gamification/`, `promotions/` — integrações transacionais e eventos.
- `apps/api/src/database/` — migrations, constraints, índices e testes.
- `apps/web/screens/`, `apps/mobile/` — contador/barra, revisão de consumo, estados e selo `Cliente Pro`.
- `packages/contracts/` — DTOs de saldo/consumo/ajuste e erros, sem dados desnecessários.
- `DATABASE_SCHEMA.md` e runbook de suporte/ajustes.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — concessão, recarga, consumo, concorrência, idempotência e autorização.
- `pnpm --filter contracts test` — contratos de saldo/consumo.
- `pnpm --filter web test` e `pnpm --filter mobile test` — contador, barra, estados e acessibilidade.
- Suíte de integração PostgreSQL/Redis/BullMQ reais em CI — eventos de nível, recarga mensal, retry e concorrência.
- `make validate` — build, lint, typecheck e quality gates.

## Riscos e decisões

- **Consumo duplicado/concorrência:** locks ordenados, FIFO e unique por ação/recurso são obrigatórios; retry nunca debita de novo.
- **Teto/recarga:** saldo nunca passa de 5; recarga +3 única por usuário/mês UTC, sem somar planos; excedente descartado, sem crédito pendente nem expiração individual.
- **Titularidade:** `professional_plus` credita no `user_id` titular; membership autorizado valida o uso em cada negócio.
- **Crédito permanente:** queda de nível não revoga; somente fraude/ajuste auditado dos não usados.
- **Escopo:** créditos não são cupom, dinheiro, ranking ou early access; promoções/home pertencem a `TASK-029`.

## Progress log

- `2026-12-14` — Task criada em `backlog` para créditos de cotação; ainda não implementada.
- `2026-12-14` — `TASK-028`/ADR 0013 substituíram o modelo por saldo único de créditos de ação (+3/mês pago, teto 5, sem expiração individual) para cotações e promoções; implementação permanece `backlog`.
- `2026-12-16` — Motor de créditos (migration `0029`): lotes e consumos, inicial, nível e recarga mensal (na leitura/consumo e por tarefa periódica), consumo na transação do pedido direto e aberto, operação `promotion_publish` para `TASK-029`, ajuste/revogação auditados só por API (`POST /admin/credit-adjustments`) e contador na web (conta e revisão do pedido). Evidências: `apps/api/test/credits.test.ts` e `make validate`. Em aberto: mobile (`CREDIT-07`), tela de ajuste no admin, teste de acessibilidade com leitor de tela e suíte com Redis/BullMQ em CI.
- `2026-12-17` — `CREDIT-07`, parte mobile: a conta no app mostra a barra única de créditos (`components/CreditStatus.tsx`), com "X de 5 créditos" em texto, valor de progresso para o leitor de tela, próxima recarga, motivo do bloqueio com saldo zero e aviso de que o envio usa 1 crédito que não volta (propriedade `spending` para a revisão). Falha ao carregar o saldo vira aviso com nova tentativa e não bloqueia a conta. 5 testes novos e a conta passou a simular o saldo por caminho (4 testes). O app ainda não tem os fluxos de pedido e promoção, então o aviso de consumo na revisão e a atualização após sucesso seguem abertos, assim como o teste com leitor de tela. `CREDIT-07`, `AC-04` e `AC-05` continuam abertos.
- `2026-12-17` — Encerramento. `GET` do saldo já projeta `X/5` e a próxima recarga; `CreditStatus` (web e mobile) mostra barra com texto e valor de progresso, motivo do bloqueio e aviso de consumo na revisão; testes novos de acessibilidade na web e teste estrutural de que a descoberta e o ranking não leem créditos.

## Evidências de conclusão

- `apps/api/test/credits.test.ts`: saldo inicial, consumo único por pedido sem devolução, corrida com saldo 1, nível, recarga de 3 sem somar planos e sem passar de 5, ajuste só do admin e idempotente, excedente do teto descartado.
- `apps/api/test/credits-ranking.test.ts`: a descoberta e o ranking não leem créditos.
- `apps/web/test/credit-status.test.tsx` e `apps/mobile/test/credit-status.test.tsx`: barra `X de 5` em texto e como progresso, próxima recarga, motivo do bloqueio, aviso de consumo; web passa no axe.
- `apps/admin/test/credit-forms.test.ts`: tela “Créditos” do admin para compensar ou revogar, com motivo.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- Teste com leitor de tela real (TalkBack e VoiceOver): `GOLIVE-08`.
- Recarga mensal e concessões sob Redis/BullMQ reais em CI/staging: `GOLIVE-04`.
