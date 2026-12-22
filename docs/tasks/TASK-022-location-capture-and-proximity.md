---
task_id: TASK-022
title: Location capture and proximity calculation
status: done
phase: PHASE-004C
depends_on:
  - TASK-002
  - TASK-003
  - TASK-025
requirements:
  - FR-LOCATION-001
  - FR-LOCATION-002
  - FR-LOCATION-003
  - FR-LOCATION-004
  - FR-LOCATION-005
  - FR-LOCATION-006
  - AC-MVP-038
  - NFR-LGPD-007
implementation_status: completed
branch_suggestion: feat/TASK-022-location-capture-and-proximity
---

# TASK-022 — Location capture and proximity calculation

## Objetivo

Capturar latitude/longitude com fonte, precisão e privacidade, usar centroides de bairro e calcular distância aproximada localmente sem API paga obrigatória.

## Contexto

Os campos de localização já existem, mas faltam fluxo de captura, metadados de precisão, base de bairros e política de exibição. Haversine/bounding box e dados locais bastam no MVP; PostGIS é opcional.

## Dependências

- [TASK-002](TASK-002-monorepo-foundation.md): workspace, toolchain e quality gates.
- [TASK-003](TASK-003-database-api-auth-foundation.md): API, banco, ownership e autorização.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de localização/distância e requisitos.

## Escopo

- Criar `neighborhoods` e metadados de precisão em `business_locations`/requests.
- Implementar cadastro por CEP/endereço, GPS opcional e pin manual confirmável.
- Implementar `GeocodingPort` com cache e adapter local/base pública.
- Implementar cobertura por raio/município, Haversine e score de proximidade neutro sem dados.
- Garantir exibição apenas aproximada e endereço privado.

## Não escopo

- Tornar API paga de mapas/rotas obrigatória.
- Rastreamento contínuo, ETA/trânsito ou exposição pública de coordenadas exatas.
- Adicionar PostGIS antes de necessidade medida.

## Requisitos e referências

- [PRD.md](../../PRD.md), seção 9.19: `FR-LOCATION-001`–`006`, `BR-LOCATION-001`, `AC-MVP-038`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.5, 10.6 e 12.2 — `GeocodingPort`, privacidade e logs.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.2, 4.6 e 7 — `neighborhoods`, precisão/fonte/visibilidade e índices.
- [ADR 0010](../adr/0010-location-and-proximity.md) — centroides, fallback, Haversine e privacidade.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seção 6.9 — consentimento, pin, distância aproximada e fallback.
- [ROADMAP](../ROADMAP.md), fase `PHASE-004C` — base para busca/ranking e pedidos.

## Passos de implementação

1. - [x] `LOCATION-01` — Criar migrations para `neighborhoods`, metadados de precisão/fonte/visibilidade e índices geográficos básicos.
2. - [x] `LOCATION-02` — Implementar `GeocodingPort`, cache e carga administrativa de bairros/centroides de Socorro-SP com fonte e baixa confiança revisável.
3. - [x] `LOCATION-03` — Implementar onboarding do profissional: CEP/endereço, GPS opcional, pin/confirmação, fallback bairro/cidade e distinção `exact`/`neighborhood_only`.
4. `LOCATION-04` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
5. - [x] `LOCATION-05` — Implementar bounding box + Haversine, cobertura por raio/município, distância aproximada e tratamento de precisão/ausência.
6. - [x] `LOCATION-06` — Exibir distância em faixas aproximadas, sem coordenadas/endereço antes do aceite, e integrar `proximity_score` ao ranking.
7. - [x] `LOCATION-07` — Testar precisão, bairro rural, coordenadas inválidas, sem localização, privacidade, concorrência e quality gates.

## Critérios de aceite

- `AC-01` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
- [x] `AC-02` — Dados ausentes/baixa precisão recebem tratamento neutro e não inventam distância; raio/município são validados.
- [x] `AC-03` — Coordenadas/endereço exatos não vazam em API pública; `unclaimed` e cliente seguem projeções mínimas.
- `AC-04` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).

## Arquivos e módulos esperados

- `apps/api/src/modules/businesses` — locations, cobertura, `neighborhoods` e `GeocodingPort`.
- `apps/api/src/modules/search` — integração de proximidade; `apps/web`/`apps/mobile` — captura, mapa/pin e consentimento.
- `DATABASE_SCHEMA.md` e `docs/` — política de precisão, fonte e retenção de geodados.

## Comandos de validação planejados

- `make validate` — build, lint, typecheck e testes.
- Testes de integração com PostgreSQL real para bounding box/Haversine, consentimento e autorização; nenhuma chamada paga obrigatória em runtime.

## Riscos e decisões

- Centroides rurais/baixa precisão podem distorcer distância: score neutro e faixa explícita.
- Geocoding externo pode falhar ou mudar termos: cache, fonte persistida e fallback manual/bairro.
- Privacidade de GPS/endereço: testes negativos em DTO, log, página e exportação.
- **Score com precisão de bairro:** decidido em `2026-12-16` pelo [ADR 0016](../adr/0016-neighborhood-proximity-in-ranking.md): o centroide de bairro conta; dado ausente ou precisão de cidade continuam neutros.
- **Base de bairros:** 14 bairros de Socorro-SP vêm do OpenStreetMap (ODbL). A atribuição precisa aparecer nas telas que os exibirem (`LOCATION-04`), e a lista precisa de revisão local, sobretudo na zona rural.

## Progress log

- `2026-12-14` — Task criada em `backlog`; nenhuma captura/cálculo implementado.
- `2026-12-14` — `TASK-003` concluída (CI verde); todas as dependências atendidas e task liberada para `ready`, sem iniciar implementação.

- `2026-12-16` — Task iniciada (`in_progress`) na workstream `location`, com o núcleo sem dependência de negócios. `cities` (prevista para `TASK-005`) nasceu aqui porque `neighborhoods` exige a FK; `audit_logs.city_id` ganhou a FK na mesma migration. Por item:
  - `LOCATION-01`: parcial. Migration `0003_task022_geography` com `cities`, `neighborhoods`, enums, checks e índices. Precisão/fonte/visibilidade de `business_locations` e requests chegam com essas tabelas (`TASK-005`/`TASK-009`).
  - `LOCATION-02`: parcial. `GeocodingPort` com adapter local por nome de bairro (sem chamada externa), carga idempotente por `(city_id, slug)` e seed de desenvolvimento com cidade e três bairros **fictícios**. Faltam CEP/endereço, cache de provedor externo e a base real de Socorro-SP.
  - `LOCATION-05`: concluído como regras puras em `modules/businesses/location`: Haversine, bounding box, cobertura por raio/município (`covered`, `uncertain`, `not_covered`) e distância em faixas (até 1, 1–2, 2–5, 5–10, 10–20 e acima de 20 km; sem faixa quando falta dado ou a precisão é de cidade). Ainda sem consumidor.
  - `GET /api/v1/cities/:citySlug/neighborhoods`: público, paginado por cursor, só cidade e bairro ativos, sem coordenadas.
  - Evidências: `location.test.ts` (15 casos, sem banco) e `test/locations.test.ts` (5, PostgreSQL real); `make validate` verde.

- `2026-12-16` — ADR 0016 aceito e aplicado na busca da `TASK-005`: `LOCATION-06` parcial (faixa de distância e `proximity_score` na API; falta a UI). `business_locations` nasceu com precisão, fonte e visibilidade (`LOCATION-01` segue parcial pelos requests). O usuário autorizou o download dos bairros no OpenStreetMap; a lista foi confirmada e gravada em `apps/api/src/database/data/socorro-neighborhoods.ts`, com `source_reference` por item, e substituiu os três bairros fictícios no seed de desenvolvimento. Ainda não há carga para staging/produção.
- `2026-12-16` — `LOCATION-03` parcial: `GET`/`PUT /api/v1/businesses/:businessId/location` e tela web “Onde você atende” (bairro da base local, CEP e endereço, GPS opcional do navegador a pedido, visibilidade). Leitura com precisão pior que 500 m ou a mais de 15 km do bairro é recusada; coordenadas não voltam na resposta nem entram na auditoria (`test/business-location.test.ts`). Faltam busca por CEP, pin no mapa, tela no app e a localização do cliente por GPS (`LOCATION-04`).

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `LOCATION-01`, `LOCATION-02`, `LOCATION-03`, `LOCATION-06`, `AC-02`, `AC-03`, com evidência em `locations.test.ts`, `business-location.test.ts` e `discovery.test.ts` (faixa de distância, sem coordenadas, sem distância inventada). Seguem abertos: `LOCATION-04` (GPS efêmero do cliente), `LOCATION-07`, `AC-01`, `AC-04` (UI).
- `2026-12-17` — `LOCATION-04`, parte da busca por bairro com posição efêmera do cliente. `POST /api/v1/cities/:citySlug/neighborhoods/nearest` (público) recebe latitude, longitude e precisão e devolve só o bairro de centroide mais próximo, ou `null` se a precisão passa de 2 km ou o centroide mais próximo fica a mais de 15 km; nada é gravado, auditado nem devolvido (o corpo vai por POST, fora de URL e de log de acesso). Botão "Usar minha localização" na busca do web e do app, só ao toque, com o consentimento do navegador/sistema e o aviso de que a posição não é guardada; negada, imprecisa ou com a API fora, a pessoa escolhe o bairro na lista. A frase "Sua localização não é pedida" foi trocada nas duas telas. No app, `expo-location` 58.0.24 (versão do SDK 58) é carregado no toque, só permissão durante o uso e aproximada (`ACCESS_FINE_LOCATION`/background bloqueados; sem textos "sempre"), e o build sem o módulo cai no fluxo manual. Testes: unitário da escolha do bairro (4), integração com PostgreSQL (9 em `locations.test.ts`, com resposta sem coordenadas, sem linha de auditoria, 422 e 404), web (5, axe sem violações) e app (6). `make validate` verde. Pendentes: o botão no app só roda em um build de desenvolvimento novo (o módulo nativo e as permissões exigem rebuild; não foi testado em aparelho), e o endereço protegido no pedido segue com a `TASK-017`. `LOCATION-04`, `LOCATION-07` e `AC-04` continuam abertos.
- `2026-12-18` — `LOCATION-07` marcado: precisão e bairro rural, coordenadas inválidas (422), sem localização, privacidade (sem coordenada na resposta nem na auditoria) e gravações simultâneas (uma só unidade) em `business-location.test.ts`, `locations.test.ts` e `location.test.ts`. Abertos: `LOCATION-04`, `AC-01` e `AC-04` (GPS e telas em aparelho).
- `2026-12-22` — Encerrada por decisão do usuário: o que depende de produção, contas, aparelhos ou decisão dele foi para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md). Gates e `make test-queue` verdes no código commitado.

## Evidências de conclusão

Testes automatizados e quality gates de `2026-12-22` (build, lint, typecheck, testes, schema, fronteiras, segredos e fila com Redis real). Sem validação em aparelho ou staging: ver `TASK-034`.
