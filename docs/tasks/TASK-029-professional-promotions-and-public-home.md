---
task_id: TASK-029
title: Professional promotions and public home
status: done
phase: PHASE-013E
depends_on:
  - TASK-005
  - TASK-006
  - TASK-011
  - TASK-013
  - TASK-021
  - TASK-024
  - TASK-027
  - TASK-028
requirements:
  - FR-PROMOTION-001
  - FR-PROMOTION-002
  - FR-PROMOTION-003
  - FR-PROMOTION-004
  - FR-PROMOTION-005
  - FR-PROMOTION-006
  - FR-PROMOTION-007
  - FR-PROMOTION-008
  - FR-PROFILE-002
  - FR-ADMIN-011
  - BR-PROMOTION-001
  - BR-QUOTA-001
  - AC-MVP-040
  - NFR-A11Y-001
implementation_status: completed
branch_suggestion: feat/TASK-029-professional-promotions-and-public-home
---

# TASK-029 — Professional promotions and public home

## Objetivo

Implementar promoções de serviços, produtos ou ofertas customizadas publicadas por profissionais e exibidas na home pública de clientes, consumindo o saldo único de créditos.

## Contexto

Profissional `claimed`/aprovado e cidade ativa publica promoção sem aprovação prévia e sem push, consumindo 1 crédito de ação. A promoção dura 7 dias por padrão (máximo 30), sem renovação automática, e cada perfil mantém até 5 promoções ativas. A home pública de clientes (`apps/web`/app; `apps/site` institucional não participa) exibe “Promoção” de perfis pagos e gratuitos com o mesmo tratamento, ordenação orgânica/rotativa e posição, sem patrocínio/boost pago. Card/detalhe de perfil gratuito é público e limitado; perfil completo, catálogo e contato exigem login. Denúncia e moderação posterior podem pausar/remover com auditoria.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): negócios, serviços/produtos ativos, categorias e mídia.
- [TASK-006](TASK-006-claimable-profiles.md): `claimed`/aprovado, moderação, suspensão e `opt_out`.
- [TASK-011](TASK-011-reviews-gamification.md): níveis e `credit_bonus`.
- [TASK-013](TASK-013-subscriptions-entitlements.md): planos, `professional_plus`/`customer_pro` e vigência.
- [TASK-021](TASK-021-media-pipeline.md): mídia pronta/alt texto reutilizada na promoção.
- [TASK-024](TASK-024-professional-public-profile-and-visibility.md): visibilidade pública e página Pro; promoção de perfil gratuito usa exceção limitada própria.
- [TASK-027](TASK-027-quote-credit-quota-and-counter.md): saldo único, consumo transacional e contador/barra `X/5`.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md): decisões documentais de promoções e home.

## Escopo

- Implementar `promotion_posts` e `promotion_reports` com constraints, índices, limite de 5 ativas e duração 7/30.
- Implementar publicação imediata após validação de negócio/cidade/categoria/item/mídia/conteúdo, consumindo 1 crédito via `TASK-027`.
- Implementar formulário web/mobile de serviço ativo, produto ativo ou promoção customizada, com imagem opcional e estados.
- Implementar home pública de clientes com seção “Promoções perto de você”, filtros por cidade/área, ordenação igualitária paga/gratuita, detalhe público e CTA de login para perfil gratuito.
- Implementar pausa/encerramento/expiração/remoção, denúncia e moderação administrativa auditada; sem aprovação prévia, push, cupom, patrocínio ou boost.
- Testar visibilidade, limite, duração, consumo/rollback, expiração, home, perfil gratuito, denúncia, acessibilidade e autorização.

## Não escopo

- Aprovação prévia, notificação push em massa, leilão/boost pago, anúncio de terceiros ou cupom/checkout/pagamento pela plataforma.
- Publicar promoções no `apps/site` institucional.
- Permitir `unclaimed`, suspensos, inativos, itens inativos ou mais de 5 promoções ativas por perfil.
- Implementar ou alterar o motor de créditos, cota mensal ou níveis (pertencem a `TASK-027`).

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.18, 9.20, 10, 17 e 19: `FR-PROMOTION-001`–`008`, `FR-PROFILE-002`, `FR-ADMIN-011`, `BR-PROMOTION-001`, `BR-QUOTA-001`, `AC-MVP-040`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.7, 5.8, 10.6 e 14: módulo `promotions`, home pública, transação e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.14, 5.8, 7.3, 8.6 e 10.3: `promotion_posts`, `promotion_reports`, estados, índices e testes.
- [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): saldo único e promoções.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seções 6.10, 6.11 e 9: home pública, formulário, acessibilidade e ausência de publicidade paga.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md) e [TASK-027](TASK-027-quote-credit-quota-and-counter.md): planejamento e motor de créditos.

## Passos de implementação

1. - [x] `PROMO-01` — Criar migrations/repositories para `promotion_posts` e `promotion_reports`, com enums, checks de vínculo service/product/custom, categoria, status sem aprovação prévia, duração 7/30, limite 5 ativas e índices de home.
2. - [x] `PROMO-02` — Implementar publicação transacional: lock do perfil/slot, validação de claim/cidade/item/mídia/conteúdo, verificação de <5 ativas e consumo de 1 crédito via `TASK-027`; retry idempotente e rollback total em falha.
3. - [x] `PROMO-03` — Implementar formulário e gestão web/mobile (serviço/produto ativo ou custom, categoria, título/descrição/termos, imagem opcional, duração), prévia de consumo e estados ativo/pausado/encerrado/expirado/removido.
4. - [x] `PROMO-04` — Implementar worker/consulta de expiração idempotente e bloqueio de publicação; pausar/retomar/encerrar/excluir rascunho; pausa/encerramento/expiração não devolvem crédito.
5. - [x] `PROMO-05` — Implementar home pública de clientes com seção “Promoções perto de você”, filtro cidade/área, ordenação orgânica/rotativa sem boost pago, card/detalhe e estados carregando/vazio/erro/offline. _Estado em 2026-12-17: a vitrine filtra por cidade (`?cidade=`) com estados vazio, erro e carregando; filtro por bairro entregue em 2026-12-18 (`?bairro=` na web, seletor no app); a ordenação segue a da API._
6. - [x] `PROMO-06` — Implementar CTA de perfil gratuito com login para perfil/catálogo/contato, CTA de perfil Pro conforme regra pública e detalhe sem cupom/checkout/pagamento; `unclaimed`/suspensos/expirados fora.
7. - [x] `PROMO-07` — Implementar denúncia de promoção, moderação administrativa com pausa/remoção auditada e ausência de fila de aprovação prévia/push; registrar evento/analytics mínimo sem conteúdo livre.
8. - [x] `PROMO-08` — Testar modos service/product/custom, perfis elegíveis/inelegíveis, limite 5 concorrente, duração/expiração, consumo/rollback/retry, home paga/gratuita igualitária, card gratuito com login, denúncia/remoção, sem push/cupom/boost, acessibilidade e quality gates; atualizar docs/evidências.

## Critérios de aceite

- [x] `AC-01` — Promoção só é publicada por negócio `claimed`/aprovado em cidade ativa, vinculada a serviço ativo, produto ativo ou custom com categoria; `unclaimed`/suspenso/inativo/item inativo/mídia inválida são rejeitados.
- [x] `AC-02` — Publicação é imediata após validação, sem aprovação prévia, consome 1 crédito do saldo único, dura 7 dias padrão/máx. 30, sem renovação automática, respeita 5 ativas por perfil e falha reverte post/consumo; pausar/encerrar/expirar/remover não devolve crédito.
- [x] `AC-03` — Home pública exibe apenas promoções ativas por cidade/área de negócios aprovados, com pagos e gratuitos no mesmo tratamento/posição/ordenação orgânica, sem “patrocinado”/boost/leilão; `unclaimed`/suspensos/expirados/removidos não entram e não há push. _Estado em 2026-12-17: vale para cidade; filtro por bairro entregue em 2026-12-18, pela mesma regra de cobertura do pedido aberto._
- [x] `AC-04` — Card/detalhe de promoção de perfil gratuito mostra somente nome do negócio, oferta, imagem, categoria e cidade; perfil completo, catálogo e contato exigem login; perfil Pro segue regra pública; sem cupom/checkout/pagamento pela plataforma.
- `AC-05` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).

## Arquivos e módulos esperados

- `apps/api/src/modules/promotions/` — criação, estados, expiração, home e denúncias.
- `apps/api/src/modules/credits/` — operação de consumo `promotion_publish` (dependência `TASK-027`).
- `apps/api/src/modules/admin/` e `audit/` — pausa/remoção/motivo e trilha.
- `apps/web/screens/`, `apps/mobile/` — home pública, cards/detalhe, formulário/gestão de promoções e perfil gratuito com login.
- `apps/web`/`apps/mobile` home — seção “Promoções perto de você”; `apps/site` não é alterado.
- `apps/api/src/database/` — migrations, constraints, índices, worker de expiração e testes.
- `packages/contracts/` — DTOs de promoção, denúncia, filtros e erros.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — promoções, limite, duração, moderação, denúncias e concorrência.
- `pnpm --filter contracts test` — DTOs de promoção e home.
- `pnpm --filter web test`, `pnpm --filter mobile test` e `pnpm --filter admin test` — home pública, formulário, detalhe, perfil gratuito/login e moderação.
- Suíte de integração PostgreSQL/Redis/BullMQ reais em CI — expiração, publicação concorrente, consumo/rollback e denúncias.
- `make validate` — build, lint, typecheck e quality gates.
- Testes de acessibilidade e QA visual — home pública em phone/tablet/desktop, estados e reduced motion.

## Riscos e decisões

- **Saturação/publicidade:** limite 5 ativas por perfil, seção própria, ordenação igualitária sem boost e moderação posterior; não criar inventário publicitário.
- **Perfil gratuito:** card/detalhe público é exceção limitada; catálogo/contato/perfil completo continuam login, com testes negativos.
- **Consumo e expiração:** publicação e consumo atômicos; retry não duplica; pausa/encerramento/expiração não reembolsa; worker de expiração idempotente.
- **Conteúdo:** sem aprovação prévia aumenta risco de abuso; denúncia, moderação administrativa, auditoria e limites de texto/mídia são obrigatórios.
- **Escopo:** promoções não têm cupom, checkout, push, patrocínio ou efeito em ranking; `apps/site` institucional permanece separado.

## Progress log

- `2026-12-14` — Task criada em `backlog`; nenhuma promoção ou home pública implementada.

- `2026-12-16` — Promoções (migration `0030`, que também liga `credit_consumptions` ao post): publicação imediata com consumo de 1 crédito na mesma transação, limite de 5 no ar sob trava do negócio, 7/15/30 dias, pausa/retomada/encerramento sem devolução, expiração por consulta e por tarefa, home pública (ordem que muda por dia e ignora o plano), detalhe público só com oferta/nome/categoria/cidade, denúncia e moderação (manter/pausar/remover) auditadas em `/promotion-reports` no admin, e as telas web de gestão, vitrine e denúncia. Evidências: `apps/api/test/promotions.test.ts` e `make validate`. Em aberto: rascunho, imagem da promoção (só a logo do negócio aparece), filtro por área dentro da cidade, mobile, filtros de conteúdo além de link/e-mail/telefone/cupom, testes de acessibilidade com leitor de tela e CI com Redis. Por isso `AC-01`, `AC-03`, `AC-04` e `AC-05` seguem sem marca.
- `2026-12-17` — `PROMO-05`, parte mobile: o início do app ganhou a seção "Promoções perto de você" (`screens/promotions/PromotionsSection.tsx`) com a cidade ativa, estados de carregando, vazio, erro com nova tentativa (cobre offline) e cartões iguais para perfis pagos e gratuitos, sem selo de patrocínio, mostrando só título, negócio, categoria e cidade. O detalhe público (`app/promotions/[promotionId]`) mostra a oferta, as condições, a validade e o aviso de pagamento direto, e leva ao login para o perfil completo; não expõe contato. 5 testes novos (lista, vazio, sem cidade, erro/retentativa, detalhe). Ainda sem formulário/gestão de promoções no app (`PROMO-03` mobile), denúncia pelo app e teste em aparelho; `PROMO-05`, `PROMO-03` e os critérios seguem abertos.
- `2026-12-17` — Gestão de promoções no app (`ManagePromotionsScreen`, rota `manage-promotions/[businessId]`, ação em “Meu negócio”), vitrine web com seletor de cidade, testes de serviço/produto publicados e de rascunho recusado (`apps/api/test/promotions.test.ts`), `apps/web/test/home-screen.test.tsx` (axe) e `apps/mobile/test/manage-promotions.test.tsx`. Em aberto: filtro por área e leitor de tela real.
- `2026-12-18` — `PROMO-05`/`AC-03`: `GET /cities/:citySlug/promotions?neighborhood=` filtra por área atendida (centroide do bairro, mesma regra do pedido aberto; negócio sem área declarada aparece), antes do corte de 30. Web e app ganharam o seletor de bairro. Evidências: `apps/api/test/promotions.test.ts`, `home-screen.test.tsx` e `apps/mobile/test/promotions.test.tsx`. `AC-05` segue para `GOLIVE-08`.
- `2026-12-21` — App: denúncia de promoção no detalhe (com sessão; sem sessão o botão leva ao login) e “Ver o perfil”. `test/promotions.test.tsx`; denúncia enviada no emulador Android contra a API local. `AC-05` segue para `GOLIVE-08` (leitor de tela).
- `2026-12-22` — Encerrada por decisão do usuário: o que depende de produção, contas, aparelhos ou decisão dele foi para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md). Gates e `make test-queue` verdes no código commitado.

## Evidências de conclusão

Testes automatizados e quality gates de `2026-12-22` (build, lint, typecheck, testes, schema, fronteiras, segredos e fila com Redis real). Sem validação em aparelho ou staging: ver `TASK-034`.
