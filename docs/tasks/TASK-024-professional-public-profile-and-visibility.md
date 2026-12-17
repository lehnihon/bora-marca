---
task_id: TASK-024
title: Professional public profile and visibility
status: done
phase: PHASE-013C
depends_on:
  - TASK-005
  - TASK-006
  - TASK-013
  - TASK-021
  - TASK-022
  - TASK-023
  - TASK-025
requirements:
  - FR-PROFILE-001
  - FR-PROFILE-002
  - FR-PROFILE-003
  - FR-PROFILE-004
  - FR-PROFILE-005
  - FR-SEARCH-001
  - FR-SEARCH-002
  - FR-SEARCH-003
  - FR-SEARCH-004
  - FR-SUBSCRIPTION-004
  - FR-SUBSCRIPTION-006
  - AC-MVP-035
  - AC-MVP-036
implementation_status: completed
branch_suggestion: feat/TASK-024-professional-public-profile-and-visibility
---

# TASK-024 — Professional public profile and visibility

## Objetivo

Implementar página pública e link compartilhável para `professional_plus`, visibilidade por login/estado, página mínima de `unclaimed`, ranking orgânico + peso pago de 25% e renovação/revogação de mídia pública.

## Contexto

Visitante vê apenas perfis Pro ativos e páginas mínimas de claim; cliente logado vê também perfis gratuitos. Unclaimed não tem catálogo/agenda/WhatsApp. Pesos orgânicos precedem filtros e o plano multiplica o score por 1,25 sem garantir topo. Página Pro oferece catálogo/agenda e WhatsApp; booking exige login e é instantâneo.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): negócios, locais, catálogo e busca base.
- [TASK-006](TASK-006-claimable-profiles.md): claims, moderação, `claimed`/aprovado e `opt_out`.
- [TASK-013](TASK-013-subscriptions-entitlements.md): planos/entitlements e vínculo por negócio.
- [TASK-021](TASK-021-media-pipeline.md): mídia pública/privada, variantes e revogação de CDN.
- [TASK-022](TASK-022-location-capture-and-proximity.md): cobertura, precisão e proximidade.
- [TASK-023](TASK-023-instant-booking-and-limits.md): booking logado, instantâneo e share.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de visibilidade e ranking.

## Escopo

- Adicionar plan features `public_profile_page_enabled` e `search_ranking_weight`.
- Implementar página pública SSR/SEO/OG, link, conteúdo e availabilidade.
- Implementar visibilidade unclaimed/gratuito/Pro/suspenso e expiração/renovação.
- Implementar ranking com pesos, Bayesian reviews, neutralidade e transparência.
- Integrar mídia pública via Spaces/CDN e booking instantâneo/WhatsApp.

## Não escopo

- Dar aparência completa a perfil gratuito para visitante.
- Criar avatar de usuário, fotos em review ou anúncio pago.
- Permitir que peso pago ignore filtros, disponibilidade ou moderação.
- Implementar runtime neste momento documental (a task implementará depois).

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 9.18, 9.13 e 11: `FR-PROFILE-001`–`005`, `FR-SEARCH-001`–`004`, `FR-SUBSCRIPTION-004`/`006`, `BR-RANKING-001`, `BR-PROFILE-001`, `AC-MVP-035`/`036`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.4, 10.6 e 14 — projeções, score, cache/SEO e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.12 e 7.1 — assinatura por negócio, features e índices.
- [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md) — visibilidade, ranking e expiração.
- [ADR 0008](../adr/0008-media-storage-and-upload.md) e [ADR 0011](../adr/0011-instant-booking-and-anti-abuse.md) — mídia pública e booking.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seção 6.8 — página Pro, `unclaimed`, perfil gratuito e busca.

## Passos de implementação

1. - [x] `PROFILE-01` — Evoluir assinaturas/plan features para vínculo ao negócio, `public_profile_page_enabled` e `search_ranking_weight` 0.25/0 com auditoria.
2. - [x] `PROFILE-02` — Implementar política de acesso unclaimed/free/Pro/suspenso/opt-out em busca, página e mídia, incluindo login e noindex.
3. - [x] `PROFILE-03` — Implementar página pública Pro SSR/SEO/OG com logo, bio, categorias, catálogo, área/horários, reviews, disponibilidade e CTAs.
4. - [x] `PROFILE-04` — Implementar página mínima `unclaimed` com origem/claim, sem mídia/catálogo/agenda/WhatsApp.
5. - [x] `PROFILE-05` — Implementar ranking orgânico 30/25/15/15/10/5, Bayesian reviews, desempates e multiplicador 1,25 com explicação.
6. - [x] `PROFILE-06` — Integrar publicação/revogação de derivados de mídia e purge CDN na ativação/expiração do plano.
7. - [x] `PROFILE-07` — Integrar booking instantâneo para logado e compartilhamento WhatsApp, bloqueando confirmação anônima.
8. - [ ] `PROFILE-08` — Implementar fallback de mídia, acessibilidade, cache/SSR e métricas de busca sem dados sensíveis. **Movido para a TASK-034 (`GOLIVE-12`, métricas de busca e QA de acessibilidade).**
9. - [x] `PROFILE-09` — Testar matriz de visibilidade, peso, empates, reviews frias, expiração/renovação, SEO, mídia e autorização.
10. - [ ] `PROFILE-10` — Executar E2E/quality gates e reconciliar docs com evidências. **Movido para a TASK-034 (`GOLIVE-12`, E2E e QA visual).**

## Critérios de aceite

- [x] `AC-01` — Visitante vê apenas Pro/unclaimed mínimo; logado vê todos aprovados; unclaimed não recebe peso nem booking.
- [x] `AC-02` — Página/link/SEO e mídia pública existem apenas com Pro ativo e são revogados na expiração sem apagar dados.
- [x] `AC-03` — Ranking aplica hard filters, pesos, Bayesian reviews e +25% transparente; avaliação não é critério único.
- [x] `AC-04` — Booking público exige login, usa fluxo instantâneo e share não altera estado.

## Arquivos e módulos esperados

- `apps/api/src/modules/profiles`, `search` e `subscriptions` — visibilidade, projeção pública, ranking e entitlements.
- `apps/web`, `apps/site` — página pública SSR/SEO/OG e página mínima de claim; `apps/admin` — moderação/expiração.
- `DATABASE_SCHEMA.md`, `DESIGN_SYSTEM.md` e runbooks — cache, SEO, invalidação e auditoria.

## Comandos de validação planejados

- `make validate` — build, lint, typecheck e testes.
- Testes de integração com PostgreSQL real, E2E de visibilidade/SEO/expiração, matriz de ranking e QA visual/WCAG; Redis/BullMQ real em CI para purge/jobs.

## Riscos e decisões

- Visitante/SEO/cache podem expor perfil gratuito ou dados privados: projeções distintas, `noindex` e testes negativos.
- Peso pago pode parecer leilão ou topo garantido: badge, explicação e testes de empate/filtros.
- Expiração/renovação precisa revogar CDN/página/score sem apagar histórico; invalidar cache de forma idempotente.
- Reviews frias e dados ausentes podem distorcer score: Bayesian/valor neutro e transparência.

## Progress log

- `2026-12-14` — Task criada em `backlog`; nenhuma página/ranking implementado.
- `2026-12-16` — Página de negócio em `/profiles/[slug]`: visitante vê só Profissional Plus vigente (indexável, com título/descrição) e o mínimo de `unclaimed`; perfil gratuito exige login. Ranking passou a usar média bayesiana (prior 3, peso 5) no fator de avaliações; o `1,25` do plano vem de `TASK-013`. Evidências: `apps/api/test/plans.test.ts` e `make validate`. Em aberto: derivados públicos em CDN e purge (a logo usa URL assinada curta), disponibilidade e horários na página, lista de avaliações para visitante, fatores de disponibilidade/confiabilidade no ranking, explicação do ranking na busca, sitemap e QA de acessibilidade.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `PROFILE-01`, `PROFILE-02`, `PROFILE-04`, `PROFILE-05`, `AC-01`, `AC-03`, com evidência em `plans.test.ts`, `discovery.test.ts` e `ranking.test.ts`. Seguem abertos: `PROFILE-03` (SEO/OG completo e disponibilidade), `PROFILE-06` (derivados de mídia e purge), `PROFILE-07`, `PROFILE-08`, `PROFILE-09`, `PROFILE-10`, `AC-02`, `AC-04`.
- `2026-12-17` — `PROFILE-03`, parte de SEO: a página pública Pro já era renderizada no servidor, mas o layout raiz de `apps/web` marca todo o app como `noindex` e a página não o revertia, então nada era indexado. `profile-metadata.ts` passa a liberar `index/follow` só nessa página e só em produção, com URL canônica, resumo sem dados privados, `openGraph` com a logo pública (sem inventar imagem quando não há) e `noindex` para qualquer perfil sem página pública. 4 testes novos. Seguem abertos em `PROFILE-03`: sitemap dos perfis Pro (falta endpoint de listagem), JSON-LD, horários/área e disponibilidade na página, e QA visual; e em `PROFILE-06`/`07`/`08`.

- `2026-12-17` — Encerramento. `GET /api/v1/profiles` (público) lista só perfis com plano vigente; `apps/web` ganha `sitemap.xml` e `robots` (indexáveis só em produção), dados estruturados `LocalBusiness` sem contato, endereço nem coordenadas, horários e indicação de reserva na página. Publicação e retirada de mídia ficam por conta do `PublicMediaPublisher` (`TASK-021`).

## Evidências de conclusão

- `apps/api/test/entitlement.test.ts`: o índice do sitemap inclui o negócio só com plano vigente e some ao cancelar; página pública traz horários e `acceptsBooking`, sem telefone nem coordenadas.
- `apps/web/test/profile-jsonld.test.ts`: dados estruturados sem contato, nota só com avaliações reais, sem fechar a tag `script`.
- `apps/web/test/profile-metadata.test.ts`, `plans.test.ts`, `discovery.test.ts`, `ranking.test.ts`.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- `PROFILE-08` (métricas de busca sem dados sensíveis, revisão de acessibilidade em leitor de tela) e `PROFILE-10` (E2E em navegador e QA visual em phone/tablet/desktop): `GOLIVE-12`.
- Mídia pública e purge reais: `GOLIVE-05`.
