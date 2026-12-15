---
task_id: TASK-025
title: Media, public profile, booking and geography planning
status: done
phase: PHASE-001F
depends_on:
  - TASK-020
requirements:
  - DEP-DOCS-001
  - FR-MEDIA-001
  - FR-PROFILE-001
  - FR-BOOKING-015
  - FR-LOCATION-001
implementation_status: completed
branch_suggestion: docs/TASK-025-media-profile-booking-geography-planning
---

# TASK-025 — Media, public profile, booking and geography planning

## Objetivo

Documentar pipeline de mídia em DigitalOcean Spaces/WebP, perfil público Pro, ranking com peso pago, agendamento instantâneo com limites e captura de localização/distância sem API paga obrigatória.

## Contexto

As decisões ampliam o MVP em quatro frentes: mídia central com variantes, página pública paga com visitante limitado, agenda confirmada automaticamente com proteção contra monopolização e geolocalização aproximada. O trabalho é exclusivamente documental; nenhum runtime será criado.

## Dependências

- [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md): catálogo opcional e comércio WhatsApp.
- [TASK-008](TASK-008-scheduled-bookings.md): agenda base.
- [TASK-013](TASK-013-subscriptions-entitlements.md): planos e entitlements.
- [TASK-005](TASK-005-business-catalog-discovery.md): negócios, locais e catálogo.

## Escopo

- Criar ADRs 0008–0011 e tasks 021–024.
- Atualizar PRD, schema, arquitetura, design system, marca, README, AGENTS, roadmap e changelog.
- Definir mídia, privacidade, ranking, limites, localização e critérios de aceite.

## Não escopo

- Implementar código, upload, Spaces, Sharp, WebP, página pública ou booking.
- Escolher fornecedor pago de mapas/geocoding.
- Alterar pagamentos diretos, anúncios ou catálogo opcional já documentado.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 9.3, 9.17–9.19 e 19: `FR-MEDIA-001`–`008`, `FR-PROFILE-001`–`005`, `FR-SEARCH-001`–`004`, `FR-BOOKING-015`–`017`, `FR-LOCATION-001`–`006`, `AC-MVP-034`–`038`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.2, 5.4–5.6, 6, 10.6 e 14 — módulos, Spaces, ranking, booking, geodados e qualidade.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.2, 4.3, 4.5, 4.12, 5.2, 7 e 8 — mídia, localização, planos, booking e retenção.
- [ADR 0008](../adr/0008-media-storage-and-upload.md), [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md), [ADR 0010](../adr/0010-location-and-proximity.md) e [ADR 0011](../adr/0011-instant-booking-and-anti-abuse.md).
- [TASK-021](TASK-021-media-pipeline.md), [TASK-022](TASK-022-location-capture-and-proximity.md), [TASK-023](TASK-023-instant-booking-and-limits.md) e [TASK-024](TASK-024-professional-public-profile-and-visibility.md) — implementação futura.
- [ROADMAP](../ROADMAP.md), fase `PHASE-001F` — fechamento documental antes de `TASK-002`.

## Passos de documentação

1. - [x] `PLAN-25-01` — Atualizar PRD com requisitos de mídia, perfil público, busca, booking e localização.
2. - [x] `PLAN-25-02` — Evoluir schema para variantes, retenção, visibilidade, assinaturas por negócio, geodata e booking.
3. - [x] `PLAN-25-03` — Criar ADRs 0008–0011 e atualizar arquitetura/design/marca.
4. - [x] `PLAN-25-04` — Criar tasks 021–024, sincronizar dependências/release e documentos raiz.
5. - [x] `PLAN-25-05` — Validar links, IDs, estados, dependências e diff; concluir com evidências.

## Critérios de aceite

- [x] `AC-01` — Mídia central, variantes, WebP e Spaces privados/CDN estão documentados sem contradizer privacidade.
- [x] `AC-02` — Visitante, cliente logado, unclaimed, gratuito e Pro têm regras de visibilidade/ranking sem ambiguidade.
- [x] `AC-03` — Booking automático, limites temporais, cancelamento/rebook e share WhatsApp estão coerentes com estados.
- [x] `AC-04` — Latitude/longitude, precisão, distância local e privacidade são capturáveis sem API paga obrigatória.
- [x] `AC-05` — Tasks, ADRs, critérios de release e documentos estão sincronizados e validados.

## Arquivos e módulos esperados

- `PRD.md`, `DATABASE_SCHEMA.md`, `ARCHITECTURE.md`, `README.md`, `AGENTS.md`.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/README.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, `docs/adr/`, `docs/tasks/`.
- Nenhum arquivo de runtime, migration física, Dockerfile ou comando executável.

## Comandos de validação planejados

- Validação documental com script Python: links Markdown, whitespace, IDs duplicados, estados/dependências/steps e XML dos SVGs.
- `git diff --check && git status --short` — confirmar somente documentação e ausência de alterações fora do escopo.

## Riscos e decisões

- Ampliação pode criar contradições com catálogo opcional, pedido aberto ou ausência de anúncios: revisão cruzada dos ADRs 0006–0011.
- Decisão de fornecedor/mídia e ranking precisa permanecer implementável sem runtime: registrar consequências e tasks 021–024 com limites claros.
- Geocoding pago não pode virar requisito oculto; fallback local/centroides e API opcional devem estar explícitos.
- Limites de booking e conclusão automática são sensíveis a fraude/UX: documentar predicado temporal exato e testes futuros.

## Progress log

- `2026-12-14` — Task criada em `in_progress` para registrar a ampliação documental aprovada.
- `2026-12-14` — PRD recebeu `FR-MEDIA-001`–`008`, `FR-PROFILE-001`–`005`, `FR-SEARCH-001`–`004`, `FR-BOOKING-015`–`017`, `FR-LOCATION-001`–`006` e `AC-MVP-034`–`038`; schema recebeu `neighborhoods`, precisão/fonte/visibilidade, `media_variants`, assinatura por `business_id`, booking instantâneo/limites e retenção.
- `2026-12-14` — ADRs 0008–0011, arquitetura, design system, marca, README/AGENTS, roadmap, changelog e tasks 008/011/013/014/005/006/009/017/021–024 foram reconciliados.
- `2026-12-14` — Validação documental passou sem links quebrados, IDs duplicados, steps inválidos ou trailing whitespace; 49 Markdown, 3 SVGs e 25 tasks verificados; `git diff --check` e `git status --short` sem alterações fora de documentação.

## Evidências de conclusão

- Regras de mídia/Spaces, visibilidade/ranking, booking instantâneo/limites e localização/distância estão no `PRD.md`, `DATABASE_SCHEMA.md`, `ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md` e `docs/BRAND.md`.
- Decisões duráveis registradas em [ADR 0008](../adr/0008-media-storage-and-upload.md), [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md), [ADR 0010](../adr/0010-location-and-proximity.md) e [ADR 0011](../adr/0011-instant-booking-and-anti-abuse.md).
- Tasks 021–024 criadas com 5–10 passos, dependências e critérios; tasks existentes reconciliadas, incluindo `TASK-014` para `AC-MVP-034`–`038`.
- Verificação final sem erros; nenhum runtime, migration física, comando executável ou segredo foi adicionado.
