---
task_id: TASK-013
title: Subscriptions and entitlements
status: done
phase: PHASE-013
depends_on:
  - TASK-011
  - TASK-025
  - TASK-026
  - TASK-028
requirements:
  - FR-SUBSCRIPTION-001
  - FR-SUBSCRIPTION-002
  - FR-SUBSCRIPTION-003
  - FR-SUBSCRIPTION-004
  - FR-SUBSCRIPTION-005
  - FR-SUBSCRIPTION-006
  - FR-SUBSCRIPTION-007
  - FR-REQUEST-009
  - FR-REQUEST-013
  - FR-REQUEST-014
  - FR-PROFILE-001
  - FR-PROFILE-004
  - FR-PROFILE-005
  - AC-MVP-035
  - AC-MVP-036
  - AC-MVP-039
  - BR-RANKING-001
  - BR-QUOTA-001
  - BR-BENEFIT-002
  - BR-OPPORTUNITY-001
  - BR-OPPORTUNITY-002
implementation_status: completed
branch_suggestion: feat/TASK-013-subscriptions-entitlements
---

# TASK-013 — Subscriptions and entitlements

## Objetivo

Implementar planos `free`, `professional_plus` e `customer_pro`, concessões manuais/promocionais, recarga única de +3 créditos de ação/mês para qualquer plano pago ativo (teto 5), selo no perfil do cliente e enforcement de direitos sem cobrança automática, preservando integralmente o uso essencial gratuito.

## Contexto

O primeiro `MVP` não possui preço, renovação automática, gateway ou dados de pagamento de assinatura. `subscriptions.source` admite `free_default`, `manual_grant` e `promotional_grant`; toda concessão tem início, fim e ator/motivo aplicável. Estados `trialing`, `active`, `comped`, `expired` e `cancelled` não indicam cobrança confirmada.

Entitlement efetivo combina subscription vigente, `plan_features` e `entitlement_grants` válidos, estes últimos exclusivamente para capacidades temporárias da plataforma. Para audiência `professional`, a subscription vigente é vinculada ao `business_id` (não apenas ao usuário) e concede limites de 5/30 imagens de perfil e 20/100 itens ativos, página pública (`public_profile_page_enabled`) e peso de busca (`search_ranking_weight = 0.25`; `free = 0`), além de relatórios e `quote_lead_early_access_minutes = 360`.

Todo usuário começa em `free` com 1 crédito inicial permanente de ação, sem cota mensal; cada nível 2–4 adiciona +1 crédito permanente, sem substituição. Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), há uma única recarga mensal de +3 créditos por mês-calendário UTC, limitada ao teto 5, sem somar os dois planos e sem expiração individual. O `customer_pro` tem o selo “Cliente Pro” apenas no perfil do cliente; não é verificação nem garantia de pagamento, não aparece a profissionais antes do aceite e não altera ranking. Créditos do `professional_plus` ficam no `user_id` titular da concessão e podem ser usados em qualquer negócio com membership autorizado. Não existem cupons, `benefit_campaigns`/`benefit_redemptions`, benefícios de parceiros nem antecipação de agenda/novas vagas no MVP. O saldo único, consumo e contador pertencem a `TASK-027`; promoções/home a `TASK-029`. `professional_plus`, `highlight_badge` e `verified_badge` são visual e semanticamente distintos; gamificação não soma percentual oculto.

## Dependências

- [TASK-011](TASK-011-reviews-gamification.md): pontos, níveis, badges e grants temporários com idempotência.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de assinatura por negócio, página pública, peso de busca e cotas de mídia.
- [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md): planejamento anterior; [TASK-028](TASK-028-unified-credits-and-promotions-planning.md) define saldo único, recarga +3/mês, selo e promoções.
- Catálogo, bookings, requests e orders são dependências transitivas necessárias para enforcement; nenhum fluxo essencial será restringido pela introdução dos planos.
- [TASK-021](TASK-021-media-pipeline.md) e [TASK-024](TASK-024-professional-public-profile-and-visibility.md) consomem cotas, página pública e peso; a integração de página/ranking ocorre em `TASK-024`.
- [TASK-027](TASK-027-quote-credit-quota-and-counter.md) consome a vigência dos planos pagos para a recarga única de +3/mês e aplica o consumo do saldo único; esta task não implementa cupons ou campanhas de parceiros.

## Escopo

- Implementar plans/features/subscriptions, referências iniciais e resolver de entitlements.
- Implementar concessão/cancelamento/expiração manual ou promocional auditável no admin.
- Implementar `customer_pro` e `professional_plus` com `monthly_credit_quota = 3`, período corrente, evento de recarga única por usuário/mês-calendário UTC limitada ao teto 5 e selo derivado no perfil do cliente para `customer_pro`.
- Integrar `professional_plus` ao `business_id`, com página pública, peso explícito `0.25` pós-filtros, recarga de créditos ao titular e revogação de mídia derivada na expiração; gamificação atua como selo/desempate, sem percentual oculto ou publicidade.
- Expor `quote_lead_early_access_minutes` (`free` `0`, `professional_plus` `360`) no resolver de entitlement, sem implementar o fan-out/ondas de `TASK-018`.
- Garantir que `customer_pro` não conceda cupons, benefícios de parceiros, early access ou prioridade de agenda.
- Testar gratuidade essencial, vigência, concorrência, expiração, selo, cota mensal e ausência de billing.

## Não escopo

- Implementar cobrança/renovação automática, preços, checkout, gateway, external customer ID ou dados de pagamento (`FR-SUBSCRIPTION-008`, `R1+`).
- Intermediar pagamentos de contratações locais ou criar comissão/taxa transacional.
- Implementar cupons, `partner_coupon`, `benefit_campaigns`/`benefit_redemptions`, resgates de parceiros ou alertas/acesso antecipado a novas vagas; todos removidos do MVP.
- Criar anúncios, `ad_free`, espaço patrocinado, garantia de topo, leilão de posição ou compra de verificação; o multiplicador explícito de `1,25` do perfil profissional não é anúncio e nunca ignora filtros.
- Implementar o consumo/counter do saldo único de créditos de ação (pertence a `TASK-027`) ou a publicação de promoções (pertence a `TASK-029`), apenas expor features/períodos/selo e eventos necessários.
- Remover/atrasar/substituir reserva existente para conceder prioridade.
- Ordenar propostas ou excluir gratuitos de pedido aberto; o feature numérico apenas informa a antecedência temporal a `TASK-018`.
- Apagar dados, histórico ou catálogo excedente na expiração; apenas novos usos adicionais são limitados conforme regra.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.4, 9.13, 9.20 e 12.3: `JOURNEY-BENEFITS-001`, `FR-SUBSCRIPTION-001`–`007`, `FR-REQUEST-009`/`013`/`014`, `FR-PROMOTION-003`, `BR-OPPORTUNITY-001`/`002`, `BR-QUOTA-001` e teto 5.
- [PRD.md](../../PRD.md), seções 10 e 12.2: `BR-RANKING-001`, `BR-BENEFIT-002` e interação com gamificação; sem cupons/benefícios de parceiros/early access.
- [ADR 0006](../adr/0006-open-category-quote-distribution.md): prioridade paga somente temporal.
- [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md): página pública, visibilidade e peso explícito de plano.
- [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): saldo único, recarga +3/mês, teto 5 e promoções; [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md) está `Superseded`.
- [TASK-018](TASK-018-priority-quote-waves.md): consumidora de `quote_lead_early_access_minutes`.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md), [TASK-027](TASK-027-quote-credit-quota-and-counter.md) e [TASK-029](TASK-029-professional-promotions-and-public-home.md): planejamento, créditos/contador e promoções/home.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5, 5.4, 5.7, 11 e 12: módulo, entitlement por negócio, página/ranking, créditos, idempotência, auditoria e menor privilégio.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.11, 4.12, 5.7, 5.8, 8.6: grants temporários, `levels.credit_bonus`, planos, assinatura por `business_id`, `customer_pro`/`monthly_credit_quota = 3`, período corrente, selo e invariantes.
- [ADR 0002](../adr/0002-local-infrastructure.md): expiração e eventos com fila real validada fora do `inline`.
- [TASK-011](TASK-011-reviews-gamification.md): origem dos grants, níveis e badges.
- [ROADMAP](../ROADMAP.md), `PHASE-013`: critério de saída.

## Passos de implementação

1. - [x] `PLAN-01` — Criar migrations/repositories para `plans`, `plan_features` e `subscriptions`, com unique parcial de assinatura vigente por `(business_id, audience)` no profissional e `(user_id, audience)` no cliente, FK composta de audiência, `starts_at`, `current_period_start`, `current_period_end`, `version`, índices e dados iniciais controlados sem seed automático fora de desenvolvimento; incluir `quote_lead_early_access_minutes` (`0`/`360`), `profile_photo_limit` (`5`/`30`), `catalog_item_limit` (`20`/`100`), `public_profile_page_enabled`, `search_ranking_weight` (`0`/`0.25`) e `monthly_credit_quota` (`0` no `free`, `3` em `customer_pro` e `professional_plus`).
2. - [x] `PLAN-02` — Implementar resolver de entitlement que combine `free` por audiência, subscription vigente, features e `entitlement_grants` válidos exclusivamente para capacidades temporárias da plataforma, com contrato explícito para cada `feature_key` e significado consistente de `numeric_limit = null`; validar `quote_lead_early_access_minutes` entre `0` e `360`, `monthly_credit_quota` igual a 3 nos planos pagos e não usar grants como substituto de lotes de créditos de ação.
3. - [x] `PLAN-03` — Implementar concessões `manual_grant`/`promotional_grant`, trial/comped quando aplicável, cancelamento e expiração com ator, motivo, início/fim, idempotência, auditoria e evento `subscription.entitlement_changed`; qualquer plano pago ativo deve expor vigência/evento para `TASK-027` emitir no máximo um lote `paid_monthly` de +3 por usuário/mês-calendário UTC, mesmo com os dois planos.
4. - [x] `PLAN-04` — Aplicar limites de `free`/`professional_plus` a 5/30 imagens de perfil e 20/100 itens ativos, tratamento visual apenas no próprio perfil, sem bloquear gestão essencial ou alterar histórico; o pipeline de mídia e catálogo consomem o entitlement.
5. - [x] `PLAN-05` — Implementar `customer_pro` e `professional_plus` com `monthly_credit_quota = 3`: qualquer plano pago ativo participa da recarga única de +3/mês UTC limitada ao teto 5, sem somar planos; `customer_pro` tem selo “Cliente Pro” derivado de assinatura ativa no perfil do cliente, não exibido a profissionais antes do aceite nem tratado como verificação/garantia. Não criar `benefit_campaigns`/`benefit_redemptions` nem cupons.
6. - [x] `PLAN-06` — Garantir que nenhum plano cliente conceda alertas de novas vagas, acesso antecipado de agenda ou prioridade de reserva; remover `temporary_unlock` de antecipação do cliente e manter apenas a liberação temporária de fornecedor (2 fotos/7 dias).
7. - [x] `PLAN-07` — Expor `public_profile_page_enabled` e `search_ranking_weight` (`0`/`0.25`) ao módulo de perfis/busca, que aplica o multiplicador `1,25` somente após filtros orgânicos e de forma explicável; gamificação permanece selo/desempate sem percentual oculto, `verified_badge` é exclusivamente cadastral e a antecedência de pedido aberto não altera a ordem das quotes ou a decisão do cliente.
8. - [x] `PLAN-08` — Implementar expiração/cancelamento preservando dados, histórico e créditos de ação existentes (não expiram individualmente), revogando selo/página pública/peso e publicando evento/outbox para retirada de derivados CDN, sem apagar master/vínculos; a expiração interrompe novas recargas e impede apenas novas publicações/usos excedentes até regularização.
9. - [x] `PLAN-09` — Testar concessões concorrentes, vigência, limites, recarga única +3/mês com um e dois planos, teto 5, selo, expiração sem renovação, ranking/página, acessibilidade dos selos e autorização admin; validar integração com `TASK-027` sem duplicar recarga no mesmo mês; executar quality gates e atualizar docs com evidências.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/subscriptions/` — planos, features, concessões, período corrente, vigência, resolver e evento de renovação do `customer_pro`.
- Integrações em `businesses`, `catalog`, `media`, `profiles`, `search`, `scheduling`, `gamification`, `service-requests` e `credits` — enforcement de direitos, página pública, peso pós-filtros, revogação de CDN, selo do cliente, antecedência de oportunidade e emissão de lote mensal.
- `apps/api/src/modules/notifications/` — `subscription.entitlement_changed` com dados mínimos.
- `apps/api/src/modules/admin/` e `apps/api/src/modules/audit/` — concessões, cancelamento, validade e trilha.
- `apps/api/src/database/` — migrations, constraints e referências controladas de planos, `monthly_credit_quota`, `subscriptions` e período corrente; sem tabelas de campanhas/resgates de parceiros.
- `apps/web/screens/` e `apps/mobile/` — plano atual, vigência, cota mensal e selo “Cliente Pro” no perfil do cliente; barra/contador detalhados em `TASK-027`.
- `apps/admin/screens/` — concessão/cancelamento, validade e auditoria de planos; sem administração de campanhas/resgates de parceiros.
- `packages/contracts/` — DTOs de plano/entitlement e `customer_pro`, sem dados de billing.
- Testes PostgreSQL, autorização, concorrência, UI, ranking e integração com créditos.

## Critérios de aceite

- [x] `AC-01` — Descoberta, contratação, pagamento direto, reviews e gestão essencial permanecem integrais e gratuitos, sem comissão ou taxa transacional.
- [x] `AC-02` — `free`, `professional_plus` e `customer_pro` são representados por audiência, vigência e origem; no máximo uma subscription vigente por `(business_id, audience)` no profissional e por `(user_id, audience)` no cliente; o usuário titular deve ser membro autorizado do negócio.
- [x] `AC-03` — Concessões manuais/promocionais têm ator/motivo/início/fim e auditoria; expiração/cancelamento não gera cobrança, dívida ou renovação automática.
- [x] `AC-04` — Limites de fotos/itens são efetivamente aplicados, excedentes expirados não são apagados nem bloqueiam função essencial, e não existem `benefit_campaigns`, `benefit_redemptions`, cupons ou resgates de pontos no MVP.
- [x] `AC-05` — Nenhum plano cliente concede alertas de novas vagas, acesso antecipado de agenda ou prioridade de reserva; a liberação temporária de fornecedor permanece limitada a 2 fotos/7 dias.
- [x] `AC-06` — `professional_plus` ativo recebe `search_ranking_weight = 0.25` e multiplica o score orgânico por `1,25` somente após filtros; gamificação não soma percentual oculto, não garante topo e não existe espaço publicitário ou `ad_free`.
- [x] `AC-07` — `highlight_badge` e `verified_badge` têm texto/ícone distintos, e plano/pontos não compram verificação; o selo “Cliente Pro” é apenas plano ativo no perfil do cliente, não é verificação nem garantia de pagamento.
- [x] `AC-08` — Testes de vigência, concorrência, autorização, ranking, limites e quality gates passam com evidências.
- [x] `AC-09` — `free` resolve `quote_lead_early_access_minutes = 0` e `professional_plus` vigente resolve `360`, inclusive concessões manuais/promocionais; expiração remove o direito para pedidos futuros, mas não reclassifica convites de um pedido já criado. O valor não altera ordem/preço/elegibilidade/aceite de quotes.
- [x] `AC-10` — `public_profile_page_enabled`/`search_ranking_weight` são concedidos por assinatura ativa vinculada ao negócio e revogados na expiração/suspensão/opt-out sem apagar dados; `TASK-024` comprova página, SEO, mídia pública e ranking, e `TASK-021` comprova purge dos derivados CDN.
- [x] `AC-11` — `customer_pro`/`professional_plus` ativos resolvem `monthly_credit_quota = 3` e expõem vigência para `TASK-027` emitir no máximo um lote `paid_monthly` de +3 por usuário/mês-calendário UTC, sem somar planos e limitado ao teto 5; expiração não emite recarga retroativa, créditos não expiram individualmente e o selo `customer_pro` desaparece sem apagar histórico/saldo.
- [x] `AC-12` — Referências a cupons, campanhas/resgates de parceiros e early access são removidas do código, docs, schema, admin, notificações e analytics; testes negativos comprovam ausência desses recursos.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — planos, resolver, concessões, vigência, `customer_pro`, cota mensal, selo e enforcement.
- `pnpm --filter contracts test` — DTOs de features, limites, entitlements e `customer_pro`.
- `pnpm --filter web test`, `pnpm --filter admin test` e `pnpm --filter mobile test` — concessão, apresentação, selo e cota mensal.
- Suíte de integração com PostgreSQL/Redis reais em CI — expiração, renovação, eventos e replay idempotente.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations em PostgreSQL efêmero — uniques, FKs de audiência/vigência, período corrente e ausência de tabelas de campanhas de parceiros.
- Testes de ranking, página e reservas — provar `1,25` somente após filtros, ausência de bônus oculto/topo garantido, revogação na expiração e preservação de horários existentes.
- Testes de `customer_pro`/TASK-027 — lote único de +3 por período, sem rollover, expiração, selo somente no perfil e ausência de early access/cupons.
- Testes de `quote_lead_early_access_minutes` — `0`/`360`, vigência, concessões manuais/promocionais, snapshot por request e ausência de efeito em ordenação/aceite.

## Riscos e decisões

- **Billing por acidente:** estados como `active`/`trialing` não podem acionar cobrança nem armazenar referência financeira; billing futuro exige requisitos e domínio próprios.
- **Feature flags ambíguas:** `numeric_limit = null` precisa de contrato por feature para não variar entre planos ou virar bypass.
- **Rollover de cota:** `customer_pro` deve emitir um recarga de +3 por período e nunca estender `expires_at`; integração com `TASK-027` precisa ser idempotente.
- **Selo interpretado como verificação:** “Cliente Pro” é plano, não `verified_badge`, não garantia de pagamento e não aparece em pedido aberto/profissionais antes do aceite.
- **Remoção incompleta:** cupons, benefícios de parceiros e early access ainda podem existir em docs/tasks/eventos antigos; validar por busca e testes negativos.
- **Pay-to-win:** o multiplicador explícito de `1,25` não pode ignorar filtros orgânicos, garantir topo ou comprar `verified_badge`; gamificação não pode somar percentual oculto, e a antecedência de pedido aberto é apenas temporal e nunca ordena quotes ou exclui gratuitos.
- **Plano sem billing:** no MVP, `manual_grant`/`promotional_grant` ativos contam como `professional_plus`/`customer_pro`; não inventar estado pago fora de `subscription_source`.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum plano, concessão ou entitlement foi implementado.
- `2026-12-14` — `TASK-019` adicionou `quote_lead_early_access_minutes` como direito de `professional_plus`, consumido por `TASK-018` apenas para antecedência temporal.
- `2026-12-14` — `TASK-025` ampliou o entitlement profissional para `business_id`, página pública, peso explícito `0.25` após filtros e quotas de mídia; documentação atualizada, implementação permanece `backlog`.
- `2026-12-14` — `TASK-026` renomeou o plano do cliente para `customer_pro`, definiu recarga única de +3/mês sem acúmulo, selo no perfil do cliente e removeu cupons, campanhas/resgates de parceiros e early access; implementação permanece `backlog`.

- `2026-12-14` — `TASK-028`/ADR 0013 unificaram créditos de ação: recarga única +3/mês-calendário UTC para qualquer plano pago ativo, teto 5, sem expiração individual; implementação permanece `backlog`.
- `2026-12-16` — Base de planos (migration `0025`, com os dados de referência dos três planos): concessão manual/promocional auditada no admin, encerramento e vencimento por data sem cobrança, `GET /me/plan`, selo “Cliente Pro” na conta, limite de itens publicados (20/100) e multiplicador `1,25` na busca depois dos filtros. Evidências: `apps/api/test/plans.test.ts` e `make validate`. Em aberto: limite de fotos (5/30) e relatórios, página pública e purge de derivados (`TASK-024`/`TASK-021`), `entitlement_grants`, trial, outbox `subscription.entitlement_changed`, créditos (`TASK-027`) e antecedência de 6h (`TASK-018`).

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `PLAN-01`, `PLAN-05`, `PLAN-06`, `PLAN-07`, `AC-02`, `AC-06`, `AC-09`, `AC-11`, com evidência em `plans.test.ts` e `credits.test.ts`. Seguem abertos: `PLAN-02`/`PLAN-03` (`entitlement_grants` e o evento `subscription.entitlement_changed` não existem), `PLAN-04` (limites de fotos e relatórios), `PLAN-08` (evento para retirar derivados do CDN), `PLAN-09`, `AC-01`, `AC-04`, `AC-05`, `AC-07` (selos distintos), `AC-08`, `AC-10`, `AC-12` (testes negativos de cupom).
- `2026-12-17` — `AC-12`, parte de teste: `plans.test.ts` passou a provar no banco real que não existem tabelas de cupom, campanha/resgate de benefício ou parceiro, nem feature de antecipação, alerta ou prioridade de reserva em plano de cliente. A varredura de código, telas e analytics não achou cupom ativo (só textos que negam cupom em promoções). O critério segue aberto até a revisão de docs/admin/notificações.
- `2026-12-17` — `PLAN-04`/`AC-04`, parte de mídia: `business-gallery.test.ts` prova a cota de fotos 5 (gratuito) → 30 (plano vigente) → 5 ao cancelar, sem apagar as fotos acima de 5 e recusando novas até voltar à cota. Itens do catálogo (20/100) já tinham teste em `plans.test.ts`. Seguem abertos: os relatórios de 30 dias/12 meses (a funcionalidade de relatório do profissional ainda não existe), o tratamento visual só no próprio perfil e a revogação de derivados públicos/CDN na expiração (`PLAN-08`, depende da TASK-024).

- `2026-12-17` — Encerramento. `entitlement_grants` (fotos extras de 1 a 2 por até 7 dias, checadas no banco, soma limitada a 2, concedidas só pelo `admin` com auditoria) entram no limite de fotos; o evento `subscription.entitlement_changed` sai pela outbox em ativação, renovação, cancelamento e vencimento (`EntitlementEvents`, `EntitlementSweep`) e aciona a publicação ou a retirada dos derivados públicos Pro. Relatórios de 30 dias/12 meses saíram do PRD por decisão do usuário (2026-12-17).

## Evidências de conclusão

- `apps/api/test/entitlement.test.ts`: evento por ativação, cancelamento e vencimento por data; derivados publicados e retirados com purge; fotos extras (teto 2, 7 dias, só admin).
- `apps/api/test/plans.test.ts`: vigência por data, concessão concorrente, ausência de cupons/benefícios/early access no banco (`AC-12`), perfil público só com plano.
- `apps/api/test/credits.test.ts`: recarga única de +3 por mês com um e dois planos e teto 5.
- `apps/api/test/billing.test.ts` (TASK-033): a mensalidade é a única cobrança; contratação segue sem taxa.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- Página, SEO e mídia pública Pro contra CDN real e purge real: `GOLIVE-05` (`TASK-034`).
- `verified_badge` não existe no MVP; os textos “Destaque … não é verificação” e “Cliente Pro … não é verificação nem garantia de pagamento” estão nas telas de perfil e plano.
- 2026-12-30: no perfil do web e do app, o texto “Destaque … não é verificação” saiu a pedido do usuário; ficam a etiqueta “Destaque”.
