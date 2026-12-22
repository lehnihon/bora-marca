---
task_id: TASK-014
title: Production readiness
status: backlog
phase: PHASE-014
depends_on:
  - TASK-001
  - TASK-002
  - TASK-003
  - TASK-004
  - TASK-005
  - TASK-006
  - TASK-007
  - TASK-008
  - TASK-009
  - TASK-010
  - TASK-011
  - TASK-012
  - TASK-013
  - TASK-015
  - TASK-016
  - TASK-017
  - TASK-018
  - TASK-019
  - TASK-020
  - TASK-021
  - TASK-022
  - TASK-023
  - TASK-024
  - TASK-025
  - TASK-026
  - TASK-027
  - TASK-028
  - TASK-029
  - TASK-030
requirements:
  - AC-MVP-001
  - AC-MVP-002
  - AC-MVP-003
  - AC-MVP-004
  - AC-MVP-005
  - AC-MVP-006
  - AC-MVP-007
  - AC-MVP-008
  - AC-MVP-009
  - AC-MVP-010
  - AC-MVP-011
  - AC-MVP-012
  - AC-MVP-013
  - AC-MVP-014
  - AC-MVP-015
  - AC-MVP-016
  - AC-MVP-017
  - AC-MVP-018
  - AC-MVP-019
  - AC-MVP-020
  - AC-MVP-021
  - AC-MVP-022
  - AC-MVP-023
  - AC-MVP-024
  - AC-MVP-025
  - AC-MVP-026
  - AC-MVP-027
  - AC-MVP-028
  - AC-MVP-029
  - AC-MVP-030
  - AC-MVP-031
  - AC-MVP-032
  - AC-MVP-033
  - AC-MVP-034
  - AC-MVP-035
  - AC-MVP-036
  - AC-MVP-037
  - AC-MVP-038
  - AC-MVP-039
  - AC-MVP-040
implementation_status: partial
branch_suggestion: feat/TASK-014-production-readiness
---

# TASK-014 — Production readiness

## Objetivo

Validar uma release candidate integrada do `MVP`, sua stack production-like e os controles operacionais necessários para uma decisão formal de go/no-go do piloto em Socorro-SP.

## Contexto

A futura stack `compose.prod.yaml` reúne PostgreSQL, Redis, API, worker, site, web e admin, com Dockerfiles em `docker/`. API e worker possuem comandos, healthchecks e políticas próprios; mobile continua fora do Compose e segue Expo/EAS. Essa topologia valida integração, mas não escolhe provedor de hosting nem exige banco gerenciado em container.

`make prod` deverá fazer build, executar migration one-shot controlada e subir/atualizar a stack de forma compatível. Nunca executa seed/reset. DigitalOcean Spaces, CDN público Pro e lifecycle são serviços externos atrás de adapter, não containers do Compose; o adapter local/double continua valendo no host. Deploy remoto e `make deploy` continuam indecisos até escolha de provedor, registry, rede, secrets e rollback. Esta task produz evidência de prontidão, não uma declaração antecipada de go-live.

## Dependências

- [TASK-001](TASK-001-documentation-foundation.md) a [TASK-013](TASK-013-subscriptions-entitlements.md), além de [TASK-015](TASK-015-experience-and-brand-foundation.md), [TASK-016](TASK-016-stacked-logo-redesign.md), [TASK-017](TASK-017-open-category-quote-requests.md), [TASK-018](TASK-018-priority-quote-waves.md), [TASK-019](TASK-019-open-quote-request-planning.md) e [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md), além d[TASK-021](TASK-021-media-pipeline.md) a [TASK-024](TASK-024-professional-public-profile-and-visibility.md), [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md), [TASK-027](TASK-027-quote-credit-quota-and-counter.md), [TASK-028](TASK-028-unified-credits-and-promotions-planning.md) e [TASK-029](TASK-029-professional-promotions-and-public-home.md): todas devem estar `done`, com evidências reconciliadas; a lista completa está no frontmatter e no índice.
- `DEP-LEGAL-001`, `DEP-DATA-001`, `DEP-OPS-001`, `DEP-COMMS-001`, `DEP-LOCATION-001` e `DEP-VERIFICATION-001` devem estar resolvidas para os fluxos reais aplicáveis antes da abertura pública.
- Provedor remoto permanece deliberadamente indeciso e não bloqueia a validação local/staging production-like; bloqueia apenas deploy remoto posterior.

## Escopo

- Implementar stack production-like, Dockerfiles e targets `prod` com migrations controladas.
- Executar quality gates completos e testes reais de filas/integrações em CI e staging.
- Revisar segurança, LGPD, privacidade progressiva de pedidos abertos, acessibilidade, desempenho, confiabilidade, observabilidade e qualidade visual/conteúdo nas quatro superfícies.
- Validar matching/fan-out, ondas `priority`/`standard`, 48h, liberação/revogação de mídia/contato e transparência da prioridade.
- Validar catálogo opcional, preços de referência, perfil sem itens e carrinho WhatsApp-first com pedido interno condicional.
- Validar mídia privada/Spaces/Sharp/WebP, página pública Pro e visibilidade, ranking com multiplicador explícito, booking instantâneo/limites e localização/distância sem API paga.
- Validar saldo único de créditos de ação: free 1 inicial +1 permanente por nível 2–4; qualquer plano pago ativo com recarga única de +3/mês-calendário UTC, teto 5, sem expiração individual; consumo atômico/idempotente por cotação ou promoção; contador/barra único `X/5`; selo Cliente Pro no perfil; ausência de cupons/benefícios de parceiros/early access.
- Validar promoções profissionais: serviço/produto ativo ou custom com categoria, publicação sem aprovação/push, duração 7/30, 5 ativas por perfil, home pública igualitária paga/gratuita sem boost/patrocínio, card de perfil gratuito com login para perfil/contato, denúncia/moderação posterior.
- Implementar/validar backups, restores e runbooks operacionais com exercícios.
- Consolidar evidências de `AC-MVP-001`–`040` e obter decisão formal de release.

## Não escopo

- Escolher provedor remoto, criar `make deploy` ou realizar abertura pública automática.
- Adicionar funcionalidades `R1+`, publicidade, gateway/split, billing automático, ranking pago de quotes ou chat complexo para “completar” a release.
- Executar seed/reset em staging/produção ou copiar dados reais de produção para local/CI.
- Rodar mobile como serviço Docker persistente ou executar migrations em cada réplica no startup.
- Declarar prontidão com incidentes críticos abertos, testes apenas `inline` ou backup sem restore ensaiado.

## Requisitos e referências

- [PRD.md](../../PRD.md), seção 19: `AC-MVP-001`–`040`, condições futuras para a primeira versão utilizável.
- [PRD.md](../../PRD.md), seções 9.2, 9.4, 9.5, 9.8, 13.1 e 13.2: catálogo opcional, preços, pedido aberto, privacidade, carrinho WhatsApp e contato.
- [PRD.md](../../PRD.md), seções 9.3, 9.17–9.19: mídia/Spaces, perfil público/ranking, booking instantâneo/limites, localização/distância e `AC-MVP-034`–`038`.
- [PRD.md](../../PRD.md), seções 9.4, 9.13, 9.20, 10, 12.2/12.3 e 19: `FR-REQUEST-014`/`015`, `FR-PROMOTION-001`–`008`, `FR-SUBSCRIPTION-004`/`005`, `BR-QUOTA-001`, `BR-PROMOTION-001`, `AC-MVP-039`/`040`, créditos/Cliente Pro e promoções/home.
- [PRD.md](../../PRD.md), seções 15–18: NFRs, analítica mínima, versões e dependências operacionais.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 6, 7 e 12–15: stack, Make, segurança, migrations, backups, testes e deployment.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 9 e 10: retenção, restore, migrations, seeds e testes obrigatórios.
- [ADR 0002](../adr/0002-local-infrastructure.md): stack production-like e filas reais.
- [ADR 0004](../adr/0004-authentication.md): configuração segura por ambiente.
- [ADR 0005](../adr/0005-client-surfaces-and-experience.md): site independente, paridade e qualidade de experiência.
- [ADR 0006](../adr/0006-open-category-quote-distribution.md): pedido aberto, ondas, privacidade e prioridade temporal.
- [ADR 0007](../adr/0007-optional-catalog-and-whatsapp-commerce.md): catálogo opcional, preços de referência e carrinho WhatsApp-first.
- [ADR 0008](../adr/0008-media-storage-and-upload.md), [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md), [ADR 0010](../adr/0010-location-and-proximity.md), [ADR 0011](../adr/0011-instant-booking-and-anti-abuse.md) e [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): mídia/Spaces, página/ranking, localização, booking instantâneo, saldo único de créditos e promoções; [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md) está `Superseded`.
- [BRAND.md](../BRAND.md) e [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): critérios normativos de revisão visual, conteúdo e acessibilidade.
- [TASK-017](TASK-017-open-category-quote-requests.md), [TASK-018](TASK-018-priority-quote-waves.md), [TASK-019](TASK-019-open-quote-request-planning.md) e [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md), [TASK-021](TASK-021-media-pipeline.md), [TASK-022](TASK-022-location-capture-and-proximity.md), [TASK-023](TASK-023-instant-booking-and-limits.md), [TASK-024](TASK-024-professional-public-profile-and-visibility.md), [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md), [TASK-027](TASK-027-quote-credit-quota-and-counter.md), [TASK-028](TASK-028-unified-credits-and-promotions-planning.md) e [TASK-029](TASK-029-professional-promotions-and-public-home.md): fluxo aberto/ondas, catálogo/carrinho, mídia/geodados, booking/página pública, créditos/Cliente Pro e promoções/home.
- [ROADMAP](../ROADMAP.md), `PHASE-014`: gate de release e dependências.

## Passos de implementação

1. - [x] `RELEASE-01` — Consolidar a matriz `AC-MVP-001`–`040`, ligando cada critério a evidências das tasks anteriores, identificando lacunas/incidentes e impedindo aceite por simples presença de código ou documento.
2. `RELEASE-02` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
3. `RELEASE-03` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
4. `RELEASE-04` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
5. `RELEASE-05` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
6. `RELEASE-06` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
7. `RELEASE-07` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
8. `RELEASE-08` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
9. `RELEASE-09` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
10. `RELEASE-10` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `docker/` — Dockerfiles production-like para serviços aplicáveis.
- `compose.prod.yaml` — PostgreSQL, Redis, API, worker, site, web e admin, sem mobile persistente.
- `Makefile` — targets `prod`, `prod-down`, `prod-logs` e `prod-ps` efetivamente validados.
- Jobs/runners de migration — execução one-shot controlada, logs seguros e compatibilidade de rollout.
- Pipelines de CI/staging — quality gates, scanning, E2E e testes reais de fila.
- Configuração de observabilidade e alertas — logs/métricas/traces minimizados.
- Runbooks operacionais e de incidente — fila, OTP, privacidade, disputa, tracking, suporte e recuperação.
- Procedimentos/scripts de backup e restore — retenção, criptografia e ensaios isolados.
- Matriz de aceite e registro go/no-go — evidências de todos os `AC-MVP-*` aplicáveis.
- Relatórios de revisão visual/SEO/conteúdo — quatro superfícies, larguras representativas, agenda, lembretes, paridade, catálogo opcional, preços e carrinho WhatsApp conforme os guias normativos.
- Documentação de release e comandos — somente comportamento comprovado, sem `make deploy` presumido.

## Critérios de aceite

- `AC-01` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-02` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-03` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-04` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-05` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-06` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-07` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-08` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-09` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-10` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-11` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-12` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-13` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- `AC-14` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `make validate` — quality gates completos na toolchain fixada.
- `make prod` — build e subida production-like com migration one-shot, sem seed/reset.
- `make prod-ps`, `make prod-logs` e `make prod-down` — inspeção e encerramento sem remoção implícita de volumes.
- Suítes E2E e de integração em CI/staging — PostgreSQL/Redis reais, jornadas críticas e comportamento distribuído.
- Runner de migration em banco limpo e em upgrade — compatibilidade e execução única observável.
- Scans de dependências/imagens e testes de segurança — evidência sem segredos ou falhas críticas abertas.
- Testes de carga, acessibilidade e Web Vitals — relatórios contra as metas do PRD.
- Revisão visual, SEO e conteúdo das quatro superfícies — evidências nas larguras representativas, cobrindo site, paridade, agenda, lembretes, pedido aberto, catálogo opcional, preços, carrinho WhatsApp, mídia, página pública Pro/unclaimed, booking instantâneo, geodados e guias de marca/design.
- Cenários de pedido aberto — fan-out em lotes, todos os elegíveis, fallback imediato, 6h delayed, aceite/cancelamento/expiração, privacidade inicial, contato pós-aceite e ausência de ranking pago.
- Cenários de catálogo/carrinho — perfil sem itens, preço sob consulta/faixa, mensagem e cópia de carrinho, URL longa, handoff sem order/review/pontos e pedido interno condicional.
- Cenários de mídia, perfil/ranking, booking e geodados — upload direto/Sharp/WebP/EXIF/GPS, URL privada/CDN Pro/purge, matriz de visibilidade, score/filtros/empate/expiração, corrida de reserva/limites temporais/rebook/share, centroides/Haversine/consentimento/privacidade; PostgreSQL real e Redis/BullMQ real em CI/staging para jobs e fan-out.
- Cenários de créditos/Cliente Pro — saldo único cap 5, free inicial/nível, recarga única +3/mês UTC com um/dois planos, retry/level-up/recarga concorrente, saldo 1/zero, FIFO, barra `X/5` acessível, selo só no perfil do cliente, ajuste admin auditado e busca negativa por cupons/benefícios/early access.
- Cenários de promoções/home — serviço/produto/custom, publicação sem aprovação/push, limite 5 concorrente, duração/expiração, consumo/rollback/retry, home pública igualitária paga/gratuita, card gratuito com login, `unclaimed`/suspensos/expirados fora, denúncia/remoção auditada e acessibilidade/QA visual.
- Procedimento documentado de backup/restore em ambiente isolado — evidência de integridade, retenção e supressões.
- Nenhum `make deploy` será criado ou validado nesta task.

## Riscos e decisões

- **Production-like não é produção:** a stack não resolve alta disponibilidade, rede, secret store, registry ou provedor; essas escolhas exigem decisão posterior e possivelmente novo ADR.
- **Backup sem restore:** sucesso de cópia não comprova recuperação; restore ensaiado e supressões reaplicadas são gate explícito.
- **Rollout e schema:** rollback destrutivo automático pode perder dados; compatibilidade expand/contract e recovery explícito são obrigatórios.
- **Falsa cobertura de fila:** testes locais `inline` não bastam; qualquer lacuna de Redis real em CI/staging bloqueia release.
- **Dependências legais/operacionais:** dados reais, parceiros e canais só entram após aprovações e responsáveis definidos; pendências críticas resultam em no-go.
- **Escopo de release:** corrigir prontidão não autoriza adicionar `R1+` ou violar guardrails para contornar limitações.
- **Serviços externos e privacidade:** Spaces/CDN/lifecycle e geocoding precisam de credenciais/CORS/lifecycle e testes de revogação; falha externa não pode expor mídia privada, coordenadas ou travar jornada essencial.
- **Dados sensíveis em evidências:** QA, backups e relatórios não podem conter tokens, coordenadas exatas, evidências de claim ou dados reais de produção.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhuma stack, pipeline, backup ou release candidate foi implementada.
- `2026-12-11` — `TASK-015` foi adicionada às dependências; release passa a exigir site na stack, revisão visual/conteúdo e evidências de `AC-MVP-024`–`027`.
- `2026-12-14` — `TASK-016` foi adicionada às dependências para validar a assinatura vertical e o monograma vigentes na revisão visual de release.
- `2026-12-14` — `TASK-017`, `TASK-018` e `TASK-019` foram adicionadas às dependências; release passa a exigir matching/waves, privacidade progressiva, AC-MVP-028–030 e documentação validada.
- `2026-12-14` — `TASK-020` adicionada às dependências; release passa a exigir catálogo opcional, preços de referência, carrinho WhatsApp-first e AC-MVP-031–033.
- `2026-12-14` — `TASK-021`–`TASK-025` adicionadas às dependências/escopo; release passa a exigir mídia Spaces/WebP, perfil público/ranking, booking instantâneo/limites, geodados/Haversine e `AC-MVP-034`–`038`.
- `2026-12-14` — `TASK-026`/`TASK-027` adicionadas às dependências; release passa a exigir `customer_pro`, créditos/cota mensal 5, barra/contador, selo no perfil do cliente, remoção de cupons/benefícios/early access e `AC-MVP-039`.
- `2026-12-14` — `TASK-028`/`TASK-029` adicionadas; release passa a exigir saldo único +3/mês pago/teto 5, promoções profissionais na home pública, sem aprovação/push/boost pago e `AC-MVP-040`.
- `2026-12-14` — `TASK-030` adicionada para validar os masters vigentes da Opção 04 (símbolo, lockup com tagline e monochrome) na revisão visual de release.
- `2026-12-18` — Stack production-like, com as dependências da task ainda abertas: `docker/{api,next,site}.Dockerfile`, `compose.prod.yaml` e `make prod`/`prod-ps`/`prod-logs`/`prod-down`. Executado com `APP_ENV=ci`: migration única com saída 0, todos os serviços no ar (API, web, admin, site, PostgreSQL e Redis saudáveis; worker com fila `bullmq`), `/api/v1/ready` 200, proxy do web 200, Swagger 404 e processo da API sem root. `RELEASE-02` segue aberto (worker sem healthcheck, imagens de ~900 MB com dependências de desenvolvimento, imagens base sem digest, segredos por arquivo de ambiente) e `RELEASE-03` também (rollout compatível e guards fora de desenvolvimento não exercitados na stack).
- `2026-12-18` — Dockerfiles reescritos para imagens menores (saída `standalone` nos apps Next, só dependências de execução na API, cache do pnpm) e healthcheck do worker (`worker-heartbeat.ts`, com teste). Essa versão **não foi construída**: o build foi interrompido e a verificação passou para `GOLIVE-14`. A evidência de `make prod` acima é da versão anterior.
- `2026-12-22` — `RELEASE-01`: criada a [matriz de aceite](../RELEASE_MATRIX.md): 23 critérios cobertos por teste, 14 parciais e 3 pendentes (`AC-MVP-019`, `020`, `023`). `AC-09` segue aberto: cobertura por teste não é aceite de release.
- `2026-12-22` — Critérios abertos transferidos para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md) a pedido do usuário; esta task volta a `backlog` e não declara prontidão de produção.

## Evidências de conclusão

Não preenchida. Serão necessários artefatos da stack com `docker/site.Dockerfile`, comandos e logs de execução, testes reais, revisões de segurança/LGPD/acessibilidade/visual/conteúdo, relatórios de carga, restore ensaiado, exercícios operacionais, matriz `AC-MVP-001`–`040`, evidências de pedido aberto/ondas/catálogo/carrinho/mídia/perfil/booking/geodados/créditos/Cliente Pro e decisão go/no-go. Nenhuma prontidão atual está sendo declarada.
