---
task_id: TASK-022
title: Location capture and proximity calculation
status: ready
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
implementation_status: not_started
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

1. - [ ] `LOCATION-01` — Criar migrations para `neighborhoods`, metadados de precisão/fonte/visibilidade e índices geográficos básicos.
2. - [ ] `LOCATION-02` — Implementar `GeocodingPort`, cache e carga administrativa de bairros/centroides de Socorro-SP com fonte e baixa confiança revisável.
3. - [ ] `LOCATION-03` — Implementar onboarding do profissional: CEP/endereço, GPS opcional, pin/confirmação, fallback bairro/cidade e distinção `exact`/`neighborhood_only`.
4. - [ ] `LOCATION-04` — Implementar localização do cliente na busca (bairro/GPS efêmero com consentimento) e endereço protegido no pedido.
5. - [ ] `LOCATION-05` — Implementar bounding box + Haversine, cobertura por raio/município, distância aproximada e tratamento de precisão/ausência.
6. - [ ] `LOCATION-06` — Exibir distância em faixas aproximadas, sem coordenadas/endereço antes do aceite, e integrar `proximity_score` ao ranking.
7. - [ ] `LOCATION-07` — Testar precisão, bairro rural, coordenadas inválidas, sem localização, privacidade, concorrência e quality gates.

## Critérios de aceite

- [ ] `AC-01` — Profissional cadastra localização por endereço/GPS/pin e distância funciona sem chamada paga em runtime.
- [ ] `AC-02` — Dados ausentes/baixa precisão recebem tratamento neutro e não inventam distância; raio/município são validados.
- [ ] `AC-03` — Coordenadas/endereço exatos não vazam em API pública; `unclaimed` e cliente seguem projeções mínimas.
- [ ] `AC-04` — Testes de geo, privacidade e UI passam com evidências.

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

## Progress log

- `2026-12-14` — Task criada em `backlog`; nenhuma captura/cálculo implementado.
- `2026-12-14` — `TASK-003` concluída (CI verde); todas as dependências atendidas e task liberada para `ready`, sem iniciar implementação.

## Evidências de conclusão

Não preenchida.
