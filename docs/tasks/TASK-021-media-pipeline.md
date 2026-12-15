---
task_id: TASK-021
title: Media storage and optimization pipeline
status: ready
phase: PHASE-004B
depends_on:
  - TASK-002
  - TASK-003
  - TASK-025
requirements:
  - FR-MEDIA-001
  - FR-MEDIA-002
  - FR-MEDIA-003
  - FR-MEDIA-004
  - FR-MEDIA-005
  - FR-MEDIA-006
  - FR-MEDIA-007
  - AC-MVP-034
  - NFR-SECURITY-006
  - NFR-PERFORMANCE-004
implementation_status: not_started
branch_suggestion: feat/TASK-021-media-pipeline
---

# TASK-021 — Media storage and optimization pipeline

## Objetivo

Implementar pipeline central de mídia com upload direto ao DigitalOcean Spaces privado, compressão WebP no cliente, normalização Sharp no worker, variantes, autorização e retenção.

## Contexto

`media_assets` centraliza metadados e `media_variants` os derivados. O Space não transforma imagens; o cliente reduz antes do upload e o worker revalida e normaliza. Mídia pública de perfil Pro usa CDN; demais conteúdos são privados e assinados.

## Dependências

- [TASK-002](TASK-002-monorepo-foundation.md): workspace, toolchain e quality gates.
- [TASK-003](TASK-003-database-api-auth-foundation.md): API, banco, ownership e autorização.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de mídia/Spaces e requisitos.

## Escopo

- Evoluir `media_assets`, criar `media_variants`, `media_purpose`, estados e retenção.
- Implementar `ObjectStoragePort`, adapters local/Spaces e URLs assinadas.
- Implementar intenção/complete de upload direto e worker Sharp/BullMQ.
- Integrar `expo-image`/`expo-image-manipulator` em web/mobile.
- Implementar publicação/revogação de derivados Pro e lifecycle/limpeza.

## Não escopo

- Criar avatar de usuário, fotos de review, comprovação de pagamento ou vídeo.
- Processar imagens em API HTTP síncrona ou confiar só na compressão do cliente.
- Publicar mídia de perfil gratuito, anexo ou evidência em CDN público.

## Requisitos e referências

- [PRD.md](../../PRD.md), seção 9.17: `FR-MEDIA-001`–`008`, `BR-MEDIA-001`/`002`, `AC-MVP-034`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.2 e 10.6 — `ObjectStoragePort`, worker idempotente e CDN restrito.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seção 4.3 — `media_assets`, `media_variants`, vínculos, quota e retenção.
- [ADR 0008](../adr/0008-media-storage-and-upload.md) — Spaces privado, upload direto, Sharp/WebP e revogação Pro.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seção 6.7 — upload, processamento, logo única e acessibilidade.
- [ROADMAP](../ROADMAP.md), fase `PHASE-004B` — saída antes de perfis e páginas públicas.

## Passos de implementação

1. - [ ] `MEDIA-01` — Criar migrations para `media_assets` evoluído, `media_variants`, `media_purpose`, estados, `retention_until`, ownership/FKs e índice de retenção.
2. - [ ] `MEDIA-02` — Implementar `ObjectStoragePort` com adapter local/test double e `SpacesObjectStorageAdapter` S3, `forcePathStyle:false`, prefixos privado/público, URL assinada e lifecycle.
3. - [ ] `MEDIA-03` — Implementar `POST media/uploads` com purpose, quotas, key imprevisível e URL pré-assinada; `complete` valida objeto e enfileira processamento idempotente.
4. - [ ] `MEDIA-04` — Implementar worker Sharp: magic bytes, limites de pixels, orientação, remoção universal de EXIF/GPS, WebP normalizado, checksum e variantes por purpose.
5. - [ ] `MEDIA-05` — Integrar `expo-image-manipulator`/`expo-image`: resize/compressão WebP, fallback JPEG/WebP Safari, HEIC no cliente, progresso, retry e preview.
6. - [ ] `MEDIA-06` — Integrar vínculos por negócio/serviço/produto/request/claim, única logo principal por negócio, privacidade e bloqueio de vínculo cruzado.
7. - [ ] `MEDIA-07` — Implementar publicação/revogação de variantes públicas por entitlement Pro, purge CDN na expiração e purge físico por retenção/lifecycle.
8. - [ ] `MEDIA-08` — Testar EXIF, decompression bomb, MIME falso, tamanho/dimensões, falhas de upload/processamento, acesso cruzado, URL expirada, retry, CDN/purge e quality gates.

## Critérios de aceite

- [ ] `AC-01` — Upload direto privado, processamento server-side e variantes são idempotentes; nenhum binário confiável fica público sem `ready`/autorização.
- [ ] `AC-02` — WebP é entregue em tamanhos corretos sem upscale; fallback funciona e EXIF/GPS são removidos de toda imagem.
- [ ] `AC-03` — Acesso privado exige autorização assinada; derivados Pro saem do ar/purge ao expirar; retenção remove objetos/DB.
- [ ] `AC-04` — UI mobile/web, limites, erros e quality gates passam com evidências.

## Arquivos e módulos esperados

- `apps/api/src/modules/media` — domínio, portas, upload/complete, worker e retenção.
- `apps/api/src/infra/storage` — adapter Spaces/S3 e adapter local/double.
- `apps/web`, `apps/mobile` — seleção, compressão WebP/fallback, preview, progresso e vínculos.
- `packages/contracts` — DTOs/schemas comuns de mídia; `DATABASE_SCHEMA.md` e runbook de lifecycle.

## Comandos de validação planejados

- `make validate` — build, lint, typecheck, testes e quality gates.
- Testes de integração com PostgreSQL real, Redis/BullMQ real em CI e executor Sharp; adapter local apenas para comportamento local.

## Riscos e decisões

- Objetos órfãos ou divergência entre DB e Spaces: reconciliação por checksum/status e lifecycle.
- Compressão do cliente não é garantia de segurança: validação server-side permanece obrigatória.
- Custo/latência de CDN e purge: monitorar revogação e testar cache residual.

## Progress log

- `2026-12-14` — Task criada em `backlog`; nenhum pipeline implementado.
- `2026-12-14` — `TASK-003` concluída (CI verde); todas as dependências atendidas e task liberada para `ready`, sem iniciar implementação.

## Evidências de conclusão

Não preenchida.
