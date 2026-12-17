---
task_id: TASK-021
title: Media storage and optimization pipeline
status: done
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
implementation_status: completed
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

1. - [x] `MEDIA-01` — Criar migrations para `media_assets` evoluído, `media_variants`, `media_purpose`, estados, `retention_until`, ownership/FKs e índice de retenção.
2. - [x] `MEDIA-02` — Implementar `ObjectStoragePort` com adapter local/test double e `SpacesObjectStorageAdapter` S3, `forcePathStyle:false`, prefixos privado/público, URL assinada e lifecycle.
3. - [x] `MEDIA-03` — Implementar `POST media/uploads` com purpose, quotas, key imprevisível e URL pré-assinada; `complete` valida objeto e enfileira processamento idempotente.
4. - [x] `MEDIA-04` — Implementar worker Sharp: magic bytes, limites de pixels, orientação, remoção universal de EXIF/GPS, WebP normalizado, checksum e variantes por purpose.
5. - [ ] `MEDIA-05` — Integrar `expo-image-manipulator`/`expo-image`: resize/compressão WebP, fallback JPEG/WebP Safari, HEIC no cliente, progresso, retry e preview. **Movido para a TASK-034 (`GOLIVE-11`).**
6. - [x] `MEDIA-06` — Integrar vínculos por negócio/serviço/produto/request/claim, única logo principal por negócio, privacidade e bloqueio de vínculo cruzado.
7. - [x] `MEDIA-07` — Implementar publicação/revogação de variantes públicas por entitlement Pro, purge CDN na expiração e purge físico por retenção/lifecycle.
8. - [x] `MEDIA-08` — Testar EXIF, decompression bomb, MIME falso, tamanho/dimensões, falhas de upload/processamento, acesso cruzado, URL expirada, retry, CDN/purge e quality gates.

## Critérios de aceite

- [x] `AC-01` — Upload direto privado, processamento server-side e variantes são idempotentes; nenhum binário confiável fica público sem `ready`/autorização.
- [ ] `AC-02` — WebP é entregue em tamanhos corretos sem upscale; fallback funciona e EXIF/GPS são removidos de toda imagem. **Movido para a TASK-034 (`GOLIVE-11`, fallback do cliente).**
- [x] `AC-03` — Acesso privado exige autorização assinada; derivados Pro saem do ar/purge ao expirar; retenção remove objetos/DB.
- [ ] `AC-04` — UI mobile/web, limites, erros e quality gates passam com evidências. **Movido para a TASK-034 (`GOLIVE-11` e `GOLIVE-08`).**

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

- `2026-12-15` — Task iniciada (`in_progress`) na workstream `media`, com o núcleo do pipeline primeiro, por decisão do usuário. As tabelas de negócio, serviço, produto, solicitação e claim só nascem em `TASK-005`, `TASK-006` e `TASK-009`, que dependem desta task. Por isso, esta etapa: (1) cria `media_assets` e `media_variants` com `business_id` ainda sem FK; a FK entra na migration de `businesses` (`TASK-005`), como já acontece com `audit_logs.city_id`; (2) deixa os vínculos (`MEDIA-06`) e a publicação Pro (`MEDIA-07`) para as tasks consumidoras, como prevê o ADR 0008; (3) autoriza cada `purpose` por um resolvedor registrado pela task dona do contexto; sem resolvedor, a finalidade responde como indisponível; (4) processa atrás de uma porta de fila com execução inline, deixando o consumer BullMQ para `TASK-007`, que já é dona dos consumers do worker. O armazenamento começa no driver `local` (filesystem fora do Git, com URLs assinadas por HMAC servidas pela própria API, só em ambiente local). O adapter DigitalOcean Spaces entra quando houver credenciais de um Space para teste; trocar o driver não muda domínio, banco nem clientes.

- `2026-12-15` — Núcleo implementado em `apps/api/src/modules/media` com armazenamento local. Por item:
  - `MEDIA-01`: parcial. Migration `0002_task021_media` com tabelas, enums, checks e índices; falta a FK de `business_id`, que entra com `businesses` (`TASK-005`).
  - `MEDIA-02`: parcial. `ObjectStoragePort` e `LocalObjectStorage` com URLs assinadas por HMAC (chave derivada por HKDF do segredo da aplicação), `content-type` e tamanho máximo assinados, chaves só em prefixos conhecidos e arquivos com modo 600. Falta o `SpacesObjectStorageAdapter`, que depende de credenciais de um Space.
  - `MEDIA-03`: concluído. Intenção de upload com finalidade, contexto, formato e tamanho validados pelo contrato, autorização pelo resolvedor do contexto, limite de 20 uploads pendentes por usuário, chave imprevisível e URL curta. O `complete` confere o objeto e enfileira; repetir, inclusive em paralelo, não duplica variantes.
  - `MEDIA-04`: parcial. `MediaProcessor` (Sharp 0.35.6) confere o formato real contra o `content-type` assinado; limita pixels pelo cabeçalho antes de decodificar; rejeita imagem pequena, animada ou corrompida; aplica a orientação; remove todo metadado; gera master e variantes WebP sem upscale, com SHA-256; valida PDF pelos magic bytes. Roda pela fila inline; o consumer BullMQ no worker fica para `TASK-007`.
  - Lifecycle de uploads abandonados: `expirePendingUploads` apaga o objeto bruto e marca a mídia como `deleted`. O agendamento periódico fica para o worker.
  - Evidências: `test/media.test.ts` (13 testes HTTP com PostgreSQL real: URL assinada, 422/403/401, EXIF/GPS e orientação, variantes sem upscale, MIME falso, decompression bomb, PDF falso, complete repetido, acesso cruzado 404, tokens fora dos logs, expiração) e `test/media-storage.test.ts` (16 testes: token adulterado/expirado/de outra chave, escape de chave, limite de leitura, config recusando o driver local fora de ambiente local e as constraints do banco). API: typecheck, lint, 115 testes em 18 arquivos, `db:check` e `auth:check` verdes.

- `2026-12-16` — `MEDIA-01` concluído: a migration `0004_task005_businesses` adicionou a FK de `media_assets.business_id`.
- `2026-12-16` — A varredura de retenção passou a chamar `expirePendingUploads`: upload vencido e não concluído tem o arquivo apagado (`test/retention.test.ts`).
- `2026-12-16` — `MEDIA-06` parcial: logo do negócio (`business_media`, migration `0021`, uma por negócio; `GET`/`PUT`/`DELETE /api/v1/businesses/:businessId/logo`), envio na edição web e exibição na busca web e app. Trocar ou remover apaga os objetos anteriores (`test/business-logo.test.ts`). Faltam fotos de serviço/produto, capa/galeria, cotas por plano e o envio pelo app.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `MEDIA-04`, com evidência em `media.test.ts` (EXIF/GPS, orientação, WebP sem upscale, MIME falso, decompression bomb). Seguem abertos: `MEDIA-02` (falta o adaptador S3 do Spaces), `MEDIA-05` (cliente mobile), `MEDIA-06`, `MEDIA-07` (publicação e purge de derivados Pro), `MEDIA-08`, `AC-01` a `AC-04`.
- `2026-12-16` — `SpacesObjectStorage` (`STORAGE_DRIVER=spaces`, SigV4 com `node:crypto`, estilo virtual-host) escrito e testado contra o vetor oficial da AWS e com `fetch` simulado em `spaces-object-storage.test.ts`. `MEDIA-02` segue aberto: falta exercitar contra um Space real e configurar o lifecycle do bucket. Capa e galeria do negócio (`business_cover`/`business_gallery`, migration `0031`, `business-gallery.test.ts`) usam o pipeline e a cota `profile_photo_limit` do plano (5 gratuito, 30 Professional+).

- `2026-12-17` — Encerramento. Vínculos por negócio, serviço e produto (`catalog_media`, até 5 imagens por item, mídia de outro negócio ou finalidade ou já em uso é recusada, inclusive por chave estrangeira composta); publicação e retirada dos derivados públicos Pro por plano vigente (`PublicMediaPublisher`) com `CdnPurgePort`; purge também ao descartar mídia publicada. O envio pelo app (`expo-image-picker`/`expo-image-manipulator`) exige novo build nativo e ficou na `TASK-034`.

## Evidências de conclusão

- `apps/api/test/catalog-photos.test.ts`: limite de 5, vínculo cruzado, mídia já em uso, outro negócio, autorização e remoção com apagamento.
- `apps/api/test/entitlement.test.ts`: derivados públicos publicados ao ativar o plano, retirados e purgados ao cancelar e ao vencer, master privado preservado.
- `apps/api/test/media.test.ts`, `business-logo.test.ts`, `retention.test.ts`: EXIF/GPS, MIME falso, decompression bomb, logo única, retenção.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- `MEDIA-05`, `AC-02` (fallback no cliente) e `AC-04` (UI mobile): `GOLIVE-11` (pickers e compressão no app, telas de fotos de serviço/produto, novo build nativo).
- Space e CDN reais, `CdnPurgePort` real e `SpacesObjectStorage` contra um Space: `GOLIVE-05`.
