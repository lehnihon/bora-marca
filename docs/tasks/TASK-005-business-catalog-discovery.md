---
task_id: TASK-005
title: Business catalog and discovery
status: done
phase: PHASE-005
depends_on:
  - TASK-003
  - TASK-004
  - TASK-020
  - TASK-021
  - TASK-022
requirements:
  - FR-CATALOG-001
  - FR-CATALOG-002
  - FR-CATALOG-003
  - FR-CATALOG-004
  - FR-CATALOG-005
  - FR-CATALOG-006
  - FR-CATALOG-007
  - FR-CATALOG-008
  - FR-CATALOG-010
  - FR-CATALOG-011
  - FR-CONTACT-006
  - BR-CATALOG-001
  - BR-PRICE-001
  - BR-RANKING-001
implementation_status: completed
branch_suggestion: feat/TASK-005-business-catalog-discovery
---

# TASK-005 — Business catalog and discovery

## Objetivo

Implementar negócios locais, catálogo híbrido e descoberta pública com isolamento por cidade, proveniência e gestão autorizada, formando a base dos três fluxos de contratação.

## Contexto

O termo de produto `provider_profile` corresponde fisicamente a `businesses`; não deve surgir uma entidade paralela. Um negócio pode combinar `scheduled_services`, `on_demand_services` e `products`, mas o catálogo de itens é opcional. Perfis `claimed`/aprovados sem itens podem declarar `business_quote_categories` e receber orçamentos; WhatsApp comercial direto também fica disponível. Agendamento interno exige serviço ativo e pedido interno de produto exige item com total calculável. Perfis `unclaimed` continuam informativos e sem contratação.

Socorro-SP será a cidade inicial, mas regras e queries não podem fixá-la. O `MVP` inclui serviços agendados/sob demanda, produtos e encomendas; ativação gradual de novas cidades é `R1+`, embora uma segunda cidade sintética seja obrigatória nos testes de isolamento.

## Dependências

- [TASK-003](TASK-003-database-api-auth-foundation.md): API, migrations, identidade, memberships-base, autorização e contratos.
- [TASK-004](TASK-004-client-foundations.md): web/admin/mobile, formulários e sessões.
- [TASK-021](TASK-021-media-pipeline.md): pipeline central, `media_assets`/variantes, upload direto e publicação/revogação CDN.
- [TASK-022](TASK-022-location-capture-and-proximity.md): bairros, precisão/fonte/visibilidade e Haversine.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de mídia, perfil público, ranking e localização.
- Importação real de fontes públicas depende de `DEP-LEGAL-001`/`DEP-DATA-001`; esta task usa apenas cadastro e fixtures sintéticas até essa aprovação.

## Escopo

- Implementar cidades, categorias, negócios, locations, memberships, capabilities, service areas e moderação-base.
- Implementar serviços, staff, produtos/opções, vínculos de mídia e disponibilidade-base com validações de publicação; itens e preço público são opcionais.
- Implementar categorias públicas de orçamento e preços `fixed`/`from`/`range`/`on_request` com nota e snapshots.
- Exibir origem de perfil `unclaimed`, correção/denúncia e ações de claim/opt-out que serão completadas em `TASK-006`.
- Criar descoberta por cidade, texto, categoria, tipo, disponibilidade, preço conhecido/sob consulta, visibilidade e proximidade aproximada quando disponível, com filtros obrigatórios antes dos pesos orgânicos; perfil sem itens exibe CTA de orçamento/WhatsApp, não estado vazio. A página pública Pro e o multiplicador de plano são integrados por `TASK-024`.
- Criar gestão web/mobile para membros autorizados e administração de cidades/categorias.

## Não escopo

- Implementar OTP, aprovação de claims ou supressão completa; isso pertence a `TASK-006`.
- Implementar reservas, requests/quotes, orders, reviews, pontos ou planos.
- Ativar novas cidades em operação real (`FR-CATALOG-009`, `R1+`).
- Adotar PostGIS obrigatoriamente, mapas/fornecedor externo ou busca geográfica complexa antes de medir necessidade.
- Criar anúncios, posição patrocinada ou bônus oculto de gamificação; o peso de `professional_plus` é multiplicador explícito de `1,25` após filtros, sem garantia de topo, e gamificação é selo/desempate (`TASK-024`).

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 2.4, 8, 9.2 e 19: catálogo híbrido/opcional, `JOURNEY-DISCOVERY-001`, `FR-CATALOG-001`–`011`, `FR-CONTACT-006` e `AC-MVP-031`/`032`.
- [PRD.md](../../PRD.md), seções 9.14, 9.17–9.19 e 10: `FR-ADMIN-001`, `BR-GENERAL-001`–`003`, `FR-MEDIA-001`–`008`, `FR-SEARCH-001`–`004`, `FR-LOCATION-001`–`006`, `BR-CATALOG-001`, `BR-PRICE-001`, `BR-RANKING-001`, `BR-LOCATION-001`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5, 5.2–5.5, 10.5, 10.6, 11 e 12: módulos, mídia, matching, busca, geodados, WhatsApp, consultas e privacidade.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.2–4.5, 7.1 e 8.2: entidades, categorias de orçamento, preços, índices, geodados e elegibilidade.
- [ADR 0003](../adr/0003-form-validation.md): formulários de gestão e validação independente.
- [ADR 0007](../adr/0007-optional-catalog-and-whatsapp-commerce.md): catálogo opcional, preço de referência e carrinho híbrido.
- [ADR 0008](../adr/0008-media-storage-and-upload.md), [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md) e [ADR 0010](../adr/0010-location-and-proximity.md): mídia, visibilidade/ranking e localização.
- [TASK-021](TASK-021-media-pipeline.md), [TASK-022](TASK-022-location-capture-and-proximity.md) e [TASK-024](TASK-024-professional-public-profile-and-visibility.md): capacidades consumidas/integradas.
- [TASK-003](TASK-003-database-api-auth-foundation.md), [TASK-004](TASK-004-client-foundations.md) e [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md): fundações e política documental consumidas.
- [ROADMAP](../ROADMAP.md), `PHASE-005`: escopo e saída.

## Passos de implementação

1. - [x] `CATALOG-01` — Criar migrations e repositories para `cities`, `categories`, `businesses`, `business_locations`, `business_members`, `business_capabilities`, `business_quote_categories`, categorias de negócio e service areas, com FKs, soft delete e constraints de tenant.
2. - [x] `CATALOG-02` — Implementar seeds sintéticos idempotentes para Socorro-SP, uma segunda cidade de teste, categorias e negócios variados, sem dados pessoais reais ou ativação operacional de nova cidade.
3. - [x] `CATALOG-03` — Implementar serviços, `staff_members`/`service_staff`, produtos, option groups/options e regras/exceções de disponibilidade, validando capability, `price_type` `fixed`/`from`/`range`/`on_request`, mín/máx e nota em minor units, duração/buffer, preparo e fulfillment; preço ausente nunca vira zero.
4. - [x] `CATALOG-04` — Consumir `media_assets` e `ObjectStoragePort` de `TASK-021` para logo única, capa/galeria, serviços e produtos, com ownership, quotas, texto alternativo e URL CDN somente quando o perfil `professional_plus` estiver ativo; não reimplementar o pipeline nem publicar mídia de perfil gratuito.
5. - [x] `CATALOG-05` — Implementar proveniência com `business_sources`, estados de moderação e apresentação de `unclaimed`, incluindo origem/coleta/ausência de verificação e entrypoints para correção, denúncia, claim e oposição.
6. - [x] `CATALOG-06` — Implementar descoberta paginada com filtros obrigatórios de cidade ativa, moderação, opt-out, publicação e visibilidade; adicionar busca textual em português, categorias de item/orçamento, tipo, preço conhecido/sob consulta e proximidade aproximada via `TASK-022` sem expor localização exata. Perfil sem itens usa categorias de orçamento e não aparece como vazio; score orgânico e peso explícito de plano são completados/integrados por `TASK-024`.
7. - [x] `CATALOG-07` — Implementar gestão de apresentação, contatos comerciais, equipe, áreas, categorias de orçamento, catálogo/preços e disponibilidade somente com membership/permissão válidos; fixture pode representar negócios `claimed` e sem itens até `TASK-006`.
8. - [x] `CATALOG-08` — Criar telas públicas/gestão web/mobile e admin com Bit Form/Zod, erros `422` e acessibilidade; exibir perfil sem catálogo como “Atende sob consulta”, CTAs de orçamento/WhatsApp, preços/faixa/sob consulta e ações adequadas a cada tipo.
9. - [x] `CATALOG-09` — Testar constraints, publicação inválida, ownership cruzado, isolamento entre cidades, buscas, ranking, perfil sem itens, preços `on_request`/faixa e filtros com “sob consulta”; executar quality gates e reconciliar migrations/índices/docs com evidências.

## Arquivos e módulos esperados

Todos os caminhos de implementação são planejados:

- `apps/api/src/modules/businesses/` — negócios, locations, memberships, capabilities, `business_quote_categories` e áreas.
- `apps/api/src/modules/catalog/` — categorias, serviços/produtos opcionais, preços de referência, staff, opções e descoberta.
- `apps/api/src/modules/scheduling/` — somente regras/exceções de disponibilidade-base para o catálogo.
- `apps/api/src/modules/admin/` — cidades, categorias e moderação operacional.
- `apps/api/src/database/` — migrations, índices e seeds sintéticos das entidades desta fase.
- `apps/web/screens/` e `apps/mobile/` — descoberta, perfil, catálogo e gestão autorizada.
- `apps/admin/screens/` — operação de cidade/categoria/moderação.
- `packages/contracts/` — DTOs de catálogo, filtros, erros e paginação sem persistência.
- Testes PostgreSQL, HTTP, formulário e E2E — isolamento e jornadas de descoberta.

## Critérios de aceite

- [x] `AC-01` — Toda descoberta aplica `city_id` e cidade `active`; uma segunda cidade sintética comprova ausência de vazamento de resultados e ações.
- [x] `AC-02` — Perfil `unclaimed` mostra origem e não verificação, permite iniciar correção/claim/opt-out e não oferece contratação.
- [x] `AC-03` — Negócio misto publica cada item somente com capability, categoria, preço coerente com `price_type` ou duração/preparo/fulfillment válidos e autorização de membership; `on_request` permanece sem valor.
- [x] `AC-04` — Serviços agendados exigem duração e staff elegível quando aplicável, mas não exigem preço; produtos/preorders validam opções, antecedência-base, pickup/delivery, faixa/nota e preço calculável quando aplicável.
- [x] `AC-05` — Busca e ordenação aplicam filtros obrigatórios e score orgânico 30/25/15/15/10/5 com valor neutro para dados ausentes; qualquer peso de plano ocorre depois e de forma explícita (`+25%` em `TASK-024`), sem espaço patrocinado.
- [x] `AC-06` — Mídia pública/privada é separada via pipeline `TASK-021`: vínculo/ownership/quotas validados, texto alternativo presente, EXIF/GPS removido, CDN público só para Pro ativo e nenhuma URL pública para gratuito/anexo/evidência.
- [x] `AC-07` — Testes de ownership, constraints, paginação, queries e quality gates passam com PostgreSQL real e evidências registradas.
- [x] `AC-08` — Perfil aprovado sem itens declara `business_quote_categories`, aparece na descoberta com CTA de orçamento/WhatsApp e não recebe booking/carrinho incompatível; não existe item fictício.
- [x] `AC-09` — `fixed`, `from`, `range` e `on_request` são exibidos/filtrados corretamente; `on_request` nunca vira zero, e preço não representa pagamento processado.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — regras, repositories, autorização e descoberta.
- `pnpm --filter contracts test` — contratos e paginação do catálogo.
- `pnpm --filter web test` e `pnpm --filter mobile test` — telas e formulários representativos.
- `make typecheck`, `make lint` e `make validate` — quality gates integrados.
- Runner de migrations e `make db-seed` em desenvolvimento — validar banco limpo e seeds sintéticos idempotentes.
- Consultas `EXPLAIN` em PostgreSQL de teste — verificar estratégia dos índices sem presumir desempenho de produção.

## Riscos e decisões

- **Dados públicos:** disponibilidade pública não estabelece base legal; nenhuma importação real ocorre sem `DEP-LEGAL-001` e proveniência completa.
- **Geografia:** B-tree/bounding box pode não bastar em escala; PostGIS é otimização posterior por medição, não dependência do `MVP`.
- **Gestão antes de claims:** testes precisam de fixtures válidas, mas a interface não pode criar ownership artificial ou contornar `TASK-006`.
- **Mídia e privacidade:** metadados EXIF e URLs permanentes podem expor dados; remoção, acesso curto e retenção devem ser testados.
- **Ranking:** pesos orgânicos não podem alterar filtros essenciais; o multiplicador de plano é explícito, posterior aos filtros e sem garantia de topo (`TASK-024`).
- **Perfil sem catálogo:** categorias de orçamento precisam de matching/autorização corretos para não gerar leads irrelevantes nem parecer item fictício.
- **Preço de referência:** `on_request`/faixa não podem ser exibidos como valor garantido ou zero; snapshots precisam preservar a ausência/faixa.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum catálogo, tabela ou descoberta foi implementado.
- `2026-12-14` — Escopo ampliado por `TASK-020`: catálogo opcional, categorias públicas de orçamento e preços `fixed`/`from`/`range`/`on_request`.

- `2026-12-16` — Task iniciada (`in_progress`, workstream `catalog`) **antes de `TASK-004`, `TASK-021` e `TASK-022` estarem `done`**, por decisão do usuário: o que falta em mídia e localização depende das tabelas desta task, e as pendências de `TASK-004` (iOS, leitores de tela) não a afetam. Os critérios de aceite não mudam. Primeira etapa, só API:
  - `CATALOG-01`: parcial. Migrations `0004_task005_businesses` (categorias, negócios, unidades, membros, capabilities, categorias de negócio e de orçamento, áreas de atendimento, FK de `media_assets.business_id`) e `0005_task005_category_guards` (o `kind` da categoria por trigger). Há só o repository de leitura da busca; os de gestão vêm com `CATALOG-07`. Ciclos de categoria e o último `owner` ativo ficam para os services de escrita.
  - `CATALOG-02`: parcial. Seed idempotente com Socorro, cidade de teste, três categorias e três negócios fictícios sob demanda. Faltam variações (produtos, agendados, sem local) e negócios na segunda cidade.
  - `CATALOG-06`: parcial. `GET /api/v1/cities/:citySlug/businesses` (exige sessão) com cidade ativa, somente `claimed`/`approved` sem exclusão nem opt-out, categoria com descendentes, área atendida, score 30/25/15/15/10/5 (ADR 0016), faixa de distância e cursor. Faltam busca textual, tipo, preço, disponibilidade e apresentação de `unclaimed` (depende de `CATALOG-05`). A ordenação é em memória, suficiente para o volume do piloto.
  - Evidências: `ranking.test.ts`, `test/discovery.test.ts` (PostgreSQL real; escolher outro bairro inverte a ordem) e `make validate` verde.
  - Segunda etapa, mesma data, tela de busca no web:
    - `CATALOG-08`: parcial. `apps/web` `/search` (exige sessão) com cidade, serviço e bairro na URL, filtros pelo kit Bit Form, faixa de distância aproximada, “Atende sob consulta”, paginação por cursor, estados de vazio/filtro inválido/indisponível e atribuição ao OpenStreetMap. Faltam CTAs de orçamento/WhatsApp (dependem do perfil e de `TASK-006`/`TASK-007`), preços, mobile, gestão e admin.
    - `CATALOG-06`: `GET /api/v1/cities` e `GET /api/v1/categories` públicos, por cursor, para montar os filtros.
    - O cabeçalho do web passou a quebrar linha para caber o quarto destino em 320px.
    - Evidências: `test/search.test.ts` (web), casos novos em `test/discovery.test.ts`, `make validate` verde e conferência no navegador (login com usuário de desenvolvimento, filtros, cidade sem resultados, 320px sem rolagem horizontal). Sem revisão com leitor de tela.
  - Terceira etapa, mesma data, gestão do próprio negócio:
    - `CATALOG-07`: parcial. `GET /api/v1/me/businesses`, `GET /api/v1/businesses/:businessId/management` e `PATCH /api/v1/businesses/:businessId` (nome, descrição, telefone comercial e categorias de orçamento), só para `owner`/`manager` ativos (`staff`, vínculo suspenso e terceiros recebem `404`), com `version` contra edição concorrente e auditoria `business_updated`. No web, “Meus negócios” e a edição em `/business/:id`. Faltam equipe, áreas, unidades, itens, preços, disponibilidade, outros contatos e mobile.
    - Editar um negócio `approved` não o devolve à moderação; a moderação continua posterior. Rever com `TASK-006`.
    - O último `owner` ativo segue sem regra, porque ainda não há edição de vínculos.
    - Evidências: `test/business-management.test.ts`, `test/business-form.test.ts`, `make validate` verde e conferência no navegador (editar, salvar, ver o efeito na busca, 320px).
  - Quarta etapa, mesma data, catálogo de serviços:
    - `CATALOG-03`: parcial. Migrations `0006_task005_services` e `0007_task005_service_category_guard`; CRUD em `/api/v1/businesses/:businessId/services` (`owner`/`manager`), preço `fixed`/`from`/`range`/`on_request` em centavos, nota sem contato, duração obrigatória no agendado, rascunho/publicado e arquivamento. Faltam produtos e opções, equipe, disponibilidade, `buffer_minutes` e política de cancelamento na interface.
    - Publicar ou salvar um serviço declara a capability correspondente (`scheduled_services`/`on_demand_services`); não há tela própria de capabilities.
    - Serviço agendado já pode ser cadastrado, mas não há reserva: staff e disponibilidade continuam pendentes (`FR-CATALOG-003`).
    - `CATALOG-06`: a categoria do filtro considera também serviços publicados; a busca mostra até três com o preço de referência.
    - `AC-09` segue aberto: faltam produtos e o filtro por preço.
    - Evidências: `test/services.test.ts`, `test/service-form.test.ts`, `make validate` verde e conferência no navegador (cadastrar, ver na lista e na busca, reabrir, remover, 320px).
  - Quinta etapa, mesma data, catálogo de produtos:
    - `CATALOG-03`: parcial. Migrations `0008_task005_products` e `0009_task005_product_category_guard`; CRUD em `/api/v1/businesses/:businessId/products` (`owner`/`manager`), pronta entrega ou encomenda (antecedência obrigatória), retirada/entrega, preço de referência, “disponível agora”, rascunho/publicado e arquivamento. Salvar declara a capability `products`. Faltam grupos de opções (variação simples de `FR-CATALOG-004`), foto, horário de corte e capacidade diária na interface, equipe e disponibilidade.
    - `CATALOG-06`: a busca mostra até três produtos publicados e disponíveis. `GET /api/v1/categories` aceita `kind=product`; o filtro da busca segue só por serviço.
    - `CATALOG-02`: seed com duas categorias de produto, ainda sem produtos.
    - `AC-09` segue aberto: falta o filtro por preço.
    - Evidências: `test/products.test.ts`, `test/product-form.test.ts`, `make validate` verde e conferência no navegador (validação de valor e antecedência, cadastrar, ver na lista e na busca, reabrir, remover, 320px). Sem revisão com leitor de tela.

  - Sexta etapa, mesma data, busca por texto:
    - `CATALOG-06`: parcial. `q` (2–80 caracteres) em `GET /api/v1/cities/:citySlug/businesses` e campo na tela `/search`. Procura no nome, itens publicados, categorias (e mães) e descrição, sem acento, exigindo todos os termos pelo começo da palavra; a correspondência pesa 1 no nome, 0,8 na oferta e 0,6 na descrição. Não reduz plural nem corrige digitação; como o ranking, roda em memória. Faltam filtros por tipo, preço e disponibilidade.
    - Evidências: `text-match.test.ts`, casos novos em `test/discovery.test.ts` e `test/search.test.ts`, `make validate` verde e conferência no navegador (buscar sem acento, 320px).

  - Sétima etapa, mesma data, equipe e disponibilidade:
    - `CATALOG-03`: parcial. Migrations `0010_task005_staff_availability` e `0011_task005_service_staff_guard` (serviço e profissional do mesmo negócio); CRUD em `/api/v1/businesses/:businessId/staff`, expediente semanal em `…/availability/hours` e bloqueios em `…/availability/exceptions`, para `owner`/`manager`, com auditoria. Horário civil convertido para UTC pelo fuso do negócio. Web em `/business/:id/staff` e `/business/:id/hours` (até dois intervalos por dia).
    - Faltam na interface: aberturas extras (`custom_open`), unidade, validade por data das regras e o escopo próprio de `staff` (não há modelo de permissão explícita). O vínculo de conta de um profissional só existe para quem cadastra (“sou eu”); convite de outras contas fica em aberto.
    - `agendamento` ainda não consome esses dados (`TASK-008`).
    - Evidências: `test/staff-availability.test.ts`, `zoned-time.test.ts` (horário de verão), `test/hours-form.test.ts`, `make validate` verde e conferência no navegador (cadastrar profissional, salvar semana, bloquear período, 320px). Sem revisão com leitor de tela.

  - Oitava etapa, mesma data, proveniência e perfil não reivindicado:
    - `CATALOG-05`: parcial. Migration `0012_task005_business_sources`; perfil sem responsável só aparece com origem revalidada há menos de 180 dias, em busca por categoria ou texto, sem catálogo, e tem página mínima pública (`GET /api/v1/profiles/:slug`, `/profiles/:slug`, sem indexação). Correção, oposição e reivindicação entram com `TASK-006`.
    - Evidências: caso novo em `test/discovery.test.ts`, `make validate` verde e conferência no navegador com perfil fictício.

- `2026-12-16` — Nona etapa: variação de produto (`product_option_groups`/`product_options`, migration `0020`) na API e no web; filtros `offer` e `price` na busca; um perfil na segunda cidade no seed.
  - `AC-01`: `test/discovery.test.ts` (cidades sem perfil em comum; bairro de outra cidade recusado; nenhuma outra ação recebe cidade). `AC-02`: busca sem item nem contato e atalho `404`; correção, claim e oposição em `test/claims.test.ts`. `AC-03` e `AC-04`: `test/services.test.ts`, `test/products.test.ts`; o total calculável só terá uso com carrinho. `AC-05`: `ranking.test.ts`. `AC-09`: `offer-match.test.ts` e conferência no navegador (variação salva e reaberta, filtro, 320px).
  - Abertos: `AC-06` (foto de serviço e produto e CDN para Pro não estão ligados ao catálogo) e `AC-08` (não há CTA de orçamento, que depende de pedidos).
- `2026-12-16` — Busca no app (cidade, texto, categoria, bairro, tipo e preço, paginação, WhatsApp e atalho para agendar), conferida no emulador Android API 33 com a API local; `test/journeys.test.tsx`. iOS não verificado.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `CATALOG-01`, `CATALOG-02`, `CATALOG-03`, `CATALOG-05`, `CATALOG-07`, `CATALOG-09`, com evidência em tabelas e migrations 0001–0012/0020/0021, `seed-directory.ts` idempotente com segunda cidade, `discovery`, `business-management`, `services`, `products`, `staff-availability`, `locations` e `business-logo`. Seguem abertos: `CATALOG-04` e `AC-06` (só a logo usa o pipeline; capa, galeria e fotos de serviço/produto não existem, e a URL é assinada, não CDN), `CATALOG-08` (mobile e admin do catálogo não existem) e `AC-08` (CTA de orçamento/WhatsApp de perfil sem itens não foi conferido ponta a ponta).
- `2026-12-16` — Capa e galeria do perfil entregues (`GET/POST/DELETE /businesses/{id}/gallery`, tela na edição do negócio, cota do plano com lock): `CATALOG-04` segue aberto pelas fotos de serviço e produto e pela URL de CDN só para Pro.
- `2026-12-18` — `AC-08` marcado: `apps/api/test/no-catalog.test.ts` mostra que o perfil sem serviços nem produtos aparece na busca pela categoria declarada, aceita orçamento e não oferece horário nem carrinho; web e app exibem “Atende sob consulta” com orçamento e WhatsApp. O app não tinha “Pedir orçamento” a um negócio específico (agora em `/quote/[slug]`) e mostrava “Ver produtos” a quem não tem produto (corrigido); testes em `direct-request.test.tsx` e `journeys.test.tsx`. Sem verificação em aparelho.
- `2026-12-18` — App: perfil do negócio e gestão (dados, serviços, produtos com variações, equipe, horários e localização). Testes em `business-manage`, `business-catalog` e `profile`. No emulador Android (API 33, API local) foram abertos com dados reais: perfil, dados do negócio, serviço (editar e salvar), horários (salvar), produto (editar e salvar), equipe e localização. Fotos, logo e galeria seguem só na web (`TASK-034` `GOLIVE-11`).
- `2026-12-21` — App: tela "Logo e fotos" (`/photos/[businessId]`) para enviar, trocar e remover logo, capa e galeria, com a cota do plano, sobre a API existente. `test/business-photos.test.tsx`; no emulador Android (API 33, armazenamento local) a tela abriu com a logo existente e uma capa foi enviada e removida. `CATALOG-04` não muda de estado.
- `2026-12-21` — A página do negócio (web e app) passou a mostrar capa, galeria e fotos de serviço e produto, que antes só quem administra via. A API entrega URLs curtas (`coverUrl`, `galleryUrls`, `photoUrls`): visitante só alcança perfil `professional_plus`, perfil gratuito exige sessão. O texto alternativo é gerado a partir do nome. Evidências: `catalog-photos.test.ts`, `business-profile.test.tsx` (web), `profile.test.tsx` (app) e `make validate`. Sem verificação visual em navegador ou aparelho. `CATALOG-04` segue aberto pela URL de CDN do perfil Pro e pelo texto alternativo informado por quem envia.
- `2026-12-21` — `FR-CATALOG-008`: a página de negócio com responsável ganhou “Informar um erro nesta página” na web e no app, que antes só o perfil não reivindicado oferecia. Envia somente correção para a fila do admin; a remoção segue exclusiva de perfil sem responsável (regra da API). Testes em `business-profile.test.tsx` (web) e `profile.test.tsx` (app). Sem verificação visual.
- `2026-12-22` — `CATALOG-04` e `AC-06` marcados: quem envia informa o texto alternativo (web e app; sem ele, descrição pelo nome) e o perfil `professional_plus` recebe URL de `MEDIA_CDN_BASE_URL`; sem a variável, URL assinada curta. Corrigido um defeito: a constraint `media_assets_public_profile_check` recusava publicar fotos de serviço e produto, e o envio de imagem por um Pro respondia `500` (migration `0043`). Evidências: `catalog-photos.test.ts`, `entitlement.test.ts`, `media.test.ts` (EXIF). O CDN real e o purge seguem em `TASK-034` (`GOLIVE-05`).
- `2026-12-22` — `CATALOG-08` marcado: faltava o admin. Backoffice ganhou "Cidades e categorias" (`FR-ADMIN-001`; `/api/v1/admin/directory|cities|categories`, só `admin`, auditado, cidade nasce inativa, nada é apagado). Evidências: `admin-directory.test.ts`, `directory.test.ts`; telas web/app do catálogo já existiam. Sem verificação visual.
- `2026-12-22` — Todos os critérios desta task estão marcados. Ela segue `in_progress` porque há dependências ainda não concluídas (`TASK-004`, `TASK-022` e as que derivam delas), presas a verificação em aparelho real e leitor de tela.
- `2026-12-22` — Encerrada por decisão do usuário: o que depende de produção, contas, aparelhos ou decisão dele foi para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md). Gates e `make test-queue` verdes no código commitado.

## Evidências de conclusão

Testes automatizados e quality gates de `2026-12-22` (build, lint, typecheck, testes, schema, fronteiras, segredos e fila com Redis real). Sem validação em aparelho ou staging: ver `TASK-034`.
