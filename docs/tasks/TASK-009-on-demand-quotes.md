---
task_id: TASK-009
title: On-demand quotes
status: done
phase: PHASE-009
depends_on:
  - TASK-005
  - TASK-007
  - TASK-020
  - TASK-021
  - TASK-022
  - TASK-026
  - TASK-028
requirements:
  - FR-REQUEST-001
  - FR-REQUEST-002
  - FR-REQUEST-003
  - FR-REQUEST-004
  - FR-REQUEST-005
  - FR-REQUEST-006
  - FR-MEDIA-003
  - FR-MEDIA-005
  - FR-MEDIA-006
  - FR-LOCATION-004
  - FR-LOCATION-005
  - FR-PAYMENT-001
  - FR-PAYMENT-002
  - FR-PAYMENT-003
  - FR-PAYMENT-004
implementation_status: completed
branch_suggestion: feat/TASK-009-on-demand-quotes
---

# TASK-009 — On-demand quotes

## Objetivo

Implementar solicitação de serviço a um único fornecedor, briefing com mídia opcional, propostas versionadas e aceite atômico de uma versão válida.

## Contexto

`service_requests` cobre serviços gerais, atendimento em casa e contextos `ride_like` sem criar um sistema autônomo de corridas. A descrição textual é sempre obrigatória, mesmo com fotos. Endereços detalhados e anexos são privados. Cada revisão gera uma `quote_version` imutável; o aceite referencia uma única quote `sent`, válida e pertencente ao request.

Depois do aceite, início, `on_the_way`, conclusão e cancelamento seguem a máquina de estado. A ação `on_the_way` registra timestamp e pode preparar elegibilidade, mas tracking consentido só será implementado em `TASK-012`. O modo direto permanece isolado; pedido aberto por categoria, convites e múltiplos orçamentos pertencem a `TASK-017`, com ondas de prioridade em `TASK-018`. O fornecedor direto pode ser perfil sem catálogo com `business_quote_categories`, sem que isso habilite booking/produto internos.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): negócios elegíveis, serviços `on_demand`, `business_quote_categories`, categorias, locations e `ObjectStoragePort`.
- [TASK-021](TASK-021-media-pipeline.md): upload/processamento privado de até 3 imagens por solicitação, sem CDN público.
- [TASK-022](TASK-022-location-capture-and-proximity.md): localização protegida, cobertura e distância aproximada do pedido.
- [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md): perfil sem catálogo e preço de referência.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md): decisões do saldo único de créditos de ação; o consumo/counter transacional de cada request é integrado por `TASK-027`, sem cota própria nesta task.
- [TASK-027](TASK-027-quote-credit-quota-and-counter.md): consumo de 1 crédito de ação por `service_request` e contador/barra único no app.
- [TASK-007](TASK-007-notifications-whatsapp.md): outbox, eventos `quote_request.*`, retries e adapters.
- Contratos transversais de pagamento e auditoria compartilhados com bookings/orders devem ter um único dono quando as tasks forem paralelas.

## Escopo

- Implementar requests, anexos privados, quotes, históricos e aceite único.
- Implementar recusa, cancelamento, expiração, início, conclusão e disputa/reversão.
- Persistir endereço/janela/contexto e acordo direto com minimização.
- Criar jornadas web/mobile e conectar notificações.
- Testar mídia, autorização, versões, concorrência, validade e idempotência.

## Não escopo

- Enviar uma solicitação a vários fornecedores, criar leilão/comparação aberta, matching por categoria ou ondas de prioridade; esses fluxos pertencem a `TASK-017`/`TASK-018`.
- Implementar chat livre, negociação por mensagens ou importação de conversa externa.
- Implementar tracking, reviews ou pontos nesta task.
- Criar tabelas de veículos/corridas ou coletar dados clínicos/sensíveis no briefing.
- Processar pagamento, guardar chave Pix, QR, comprovante, cartão ou credenciais.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.4, 9.17, 9.19 e 11.2: `JOURNEY-REQUEST-001`, `FR-REQUEST-001`–`006`, `FR-MEDIA-003`/`005`/`006`, `FR-LOCATION-004`/`005` e estados.
- [PRD.md](../../PRD.md), seções 9.7, 13.2 e 14: pagamento direto e eventos `quote_request.*`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.2, 5.5, 11, 12 e 14: mídia, geodados, contratos, privacidade e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.3, 4.6, 5.3, 8.3, 9 e 10.3: mídia privada, geodados, invariantes, aceite, retenção e testes.
- [ADR 0003](../adr/0003-form-validation.md): briefing e revisão com Bit Form/Zod.
- [ADR 0008](../adr/0008-media-storage-and-upload.md), [ADR 0010](../adr/0010-location-and-proximity.md) e [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): mídia privada/limites, localização protegida/distância e saldo único de créditos de ação.
- [TASK-005](TASK-005-business-catalog-discovery.md), [TASK-007](TASK-007-notifications-whatsapp.md), [TASK-021](TASK-021-media-pipeline.md) e [TASK-022](TASK-022-location-capture-and-proximity.md): dependências técnicas.
- [TASK-017](TASK-017-open-category-quote-requests.md) e [TASK-018](TASK-018-priority-quote-waves.md): extensão aberta consumida pelo modo direto sem duplicar a fundação de quotes.
- [ROADMAP](../ROADMAP.md), `PHASE-009`: escopo e saída.

## Passos de implementação

1. - [x] `QUOTE-01` — Criar migrations/repositories para `service_requests`, attachments, `quotes` e históricos, com exactly-one/coerência de negócio, FK composta de quote aceita, uniques, `version`, snapshots e idempotency keys; usar nos contratos e no enum canônico `direct_payment_method` somente `pix`, `cash`, `provider_card_machine` e `other_direct`.
2. - [x] `QUOTE-02` — Implementar criação de request para fornecedor elegível com categoria, descrição textual, local/urgência e janela/timezone; aceitar serviço `on_demand` ativo ou `business_quote_categories` do perfil sem catálogo; validar contexto `general`/`home_service`/`ride_like` sem expor endereço publicamente.
3. - [x] `QUOTE-03` — Integrar `TASK-021` para upload/remoção de até 3 fotos (320/720/1280 WebP) por solicitação, opcionais e privadas, com URL assinada curta, MIME/magic bytes/tamanho/propriedade, EXIF/GPS removido, retry idempotente e alternativa textual obrigatória; nunca CDN público.
4. - [x] `QUOTE-04` — Implementar `submitted`, `viewed`, recusa fundamentada e proposta com escopo, valor em minor units, condições, deslocamento, disponibilidade e `valid_until`, mantendo autorização de membership e histórico.
5. - [x] `QUOTE-05` — Implementar revisões como novas `quote_version` imutáveis, superseding da anterior, expiração e regras de cancelamento antes/depois do aceite sem reescrever o combinado histórico.
6. - [x] `QUOTE-06` — Implementar aceite transacional com lock de request/quote, validação de cliente/status/validade, unique de aceite, `accepted_quote_id`, snapshots, fechamento das demais propostas, histórico e outbox idempotentes.
7. - [x] `QUOTE-07` — Implementar início, `on_the_way_at`, chegada manual, conclusão, cancelamento, disputa e reversão; registrar método/status direto declarado sem acoplar pagamento à execução ou criar tracking antes de `TASK-012`.
8. - [x] `QUOTE-08` — Criar telas de briefing, anexos, propostas e acompanhamento com Bit Form/Zod/`422`, visibilidade por parte e eventos `quote_request.*`; falha de notificação não bloqueia estados.
9. - [x] `QUOTE-09` — Testar requests com/sem mídia, limites, acesso cruzado, duas propostas/aceites concorrentes, validade, retries, retenção e transições; executar quality gates e atualizar documentação com evidências.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/service-requests/` — briefing, contexto, anexos e ciclo de vida.
- `apps/api/src/modules/quotes/` — versões, validade, aceite e histórico.
- `apps/api/src/modules/notifications/` — eventos `quote_request.*`.
- `apps/api/src/database/` — migrations, FKs, uniques, índices e retenção.
- `apps/web/screens/` e `apps/mobile/` — solicitação, proposta e acompanhamento.
- Área de fornecedor em web/mobile — visualização, recusa e propostas.
- `apps/admin/screens/` — disputa/correção excepcional auditada.
- `packages/contracts/` — DTOs de briefing, mídia, quote e transições.
- Testes PostgreSQL, storage, HTTP, fila e formulários.

## Critérios de aceite

- [x] `AC-01` — Request exige fornecedor/categoria/descrição/local/urgência, aceita contextos previstos e mantém endereço detalhado restrito às partes autorizadas.
- [x] `AC-02` — Fotos obedecem quantidade e tamanho via pipeline privado `TASK-021`; descrição textual permanece obrigatória, EXIF/GPS é removido, URL assinada curta/ownership é exigida e anexos nunca aparecem em CDN/galerias públicas.
- [x] `AC-03` — Cada revisão cria versão imutável e somente quote `sent`, do request e dentro de `valid_until`, pode ser aceita.
- [x] `AC-04` — Dois aceites concorrentes não produzem duas quotes aceitas nem estados divergentes; retry retorna o mesmo resultado idempotente.
- [x] `AC-05` — Recusa, cancelamento, expiração, início, conclusão e disputa seguem as máquinas de estado com ator/motivo/data.
- [x] `AC-06` — Pagamento direto é apenas declarativo; migrations e contracts usam o mesmo enum canônico `direct_payment_method` com `pix`, `cash`, `provider_card_machine` e `other_direct`, sem qualquer instrumento financeiro persistido.
- [x] `AC-07` — Eventos críticos são deduplicados e a tela preserva o estado atual quando push/email/WhatsApp falham.
- [x] `AC-08` — Testes de mídia, segurança, concorrência, retenção e quality gates passam com evidências.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — requests, quotes, estados, autorização e concorrência.
- `pnpm --filter contracts test` — contratos de briefing, quote e erros.
- `pnpm --filter web test` e `pnpm --filter mobile test` — formulários, mídia e acompanhamento.
- Suíte de integração BullMQ em CI — expiração e eventos com Redis real.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations em PostgreSQL efêmero — FKs compostas, uniques e estados.
- Testes de storage em adapter controlado — limites, privacidade, URLs e retenção.

## Riscos e decisões

- **Mídia sensível:** anexos podem conter pessoas, endereços ou metadados; acesso curto, minimização e retenção de até 90 dias após encerramento/conclusão devem ser aplicados, salvo exceção documentada.
- **Aceite concorrente:** validação prévia sem lock é insuficiente; transação e constraints sustentam a invariante.
- **Pagamento transversal:** todas as migrations e contracts de engajamento devem compartilhar `direct_payment_method` com exatamente `pix`, `cash`, `provider_card_machine` e `other_direct`, sem dados de gateway; mudanças comuns entre `TASK-008`/`009`/`010` mantêm dono único e testes de contrato/migration.
- **Escopo `ride_like`:** origem/destino não autorizam criar plataforma autônoma de transporte nem rastreamento fora das regras de `TASK-012`.
- **Sem áudio ([ADR 0021](../adr/0021-no-audio-attachments.md)):** áudios vão pelo WhatsApp, fora da plataforma.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum request, quote ou anexo foi implementado.
- `2026-12-14` — `TASK-026` adicionou dependência documental e integração futura com `TASK-027` para consumo de 1 crédito de cotação por request; implementação permanece `backlog`.
- `2026-12-14` — `TASK-028`/ADR 0013 substituíram o modelo por saldo único de créditos de ação (+3/mês pago, teto 5); o request direto continua consumindo 1 crédito via `TASK-027`.
- `2026-12-14` — Escopo delimitado ao modo direto; pedido aberto e waves foram separados em `TASK-017`/`TASK-018`.
- `2026-12-14` — `TASK-020` permitiu fornecedor direto sem catálogo via `business_quote_categories`.
- `2026-12-16` — Modo direto entregue na API e na web: migration `0022`, módulo `apps/api/src/modules/quotes/`, varredura de validade/expiração, eventos `quote_request.*` e telas de pedido, caixa do negócio e acompanhamento. Evidências: `apps/api/test/service-requests.test.ts` (PostgreSQL real, inclui aceites concorrentes e visibilidade), `request-lifecycle.test.ts`, `apps/web/test/request-forms.test.ts`, `make validate` e percurso manual no navegador (pedir, propor, aceitar; 320 px sem rolagem horizontal). Decisões: pedido sem contratação vence em 14 dias; a proposta vale até 23h59 da data informada, no fuso da cidade. Em aberto: anexos (fotos e áudio, `QUOTE-03`/`AC-02`; o pipeline de mídia ainda não aceita áudio), reversão de conclusão pelo admin, telas mobile, consumo de crédito (`TASK-027`), retenção/anonimização de endereço e telefone do pedido, data proposta/duração nas telas (a API já aceita) e teste de fila com Redis.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Nada novo pôde ser marcado com evidência. Seguem abertos: `QUOTE-01`/`QUOTE-03`/`AC-02` (anexos de foto e áudio não existem), `QUOTE-07` (reversão de disputa não comprovada), `QUOTE-08`, `QUOTE-09`, `AC-07`, `AC-08`.
- `2026-12-16` — `QUOTE-03`/`AC-02` ganharam as fotos (até 3, 720/1280 WebP via pipeline privado, ownership e URL curta) em `request-attachments.test.ts`; seguem abertos o áudio de 2 minutos e a variante de 320 px.
- `2026-12-17` — `QUOTE-07`: faltava decidir uma contestação, que antes ficava aberta para sempre sem ação possível. Migration `0033` e módulo `disputes`: o suporte (`support_agent`/`admin`) vê a fila de conclusões contestadas dos três tipos (horário, pedido de orçamento, pedido de produto) e decide com motivo auditado: rejeitar a contestação (a conclusão volta a valer para avaliação e pontos) ou reverter a conclusão (`completion_reversed_at`, segue fora de avaliação e pontos). Nenhuma decisão altera pagamento, nota ou histórico, e uma contestação já decidida responde 409. Tela admin "Conclusões contestadas". Evidências: 3 testes em `reviews.test.ts` (média antes/depois, autorização 403 para cliente e moderação, 409 em decisão repetida, 422 sem motivo, 404 inexistente), `admin-rules.test.ts` e `make validate`. `QUOTE-01`, `03`, `08`, `09` seguem abertos; o estorno de pontos pela reversão é recalculado na leitura do extrato, como já era com a contestação.
- `2026-12-17` — `AC-07`: `service-requests.test.ts` empilha 30 falhas de envio, e o pedido segue de criado a aceito e em atendimento, com a tela lendo o estado atual; repetir o aceite devolve o mesmo estado e não publica outro evento na outbox (contagem igual antes e depois). Entregas por canal e reprocessamento seguem na TASK-007.
- `2026-12-18` — App: o profissional ganhou a caixa de pedidos, enviar e retirar proposta, recusar, cancelar, contestar e declarar pagamento. No emulador Android: pedido direto, proposta do profissional, aceite, conclusão (pela API) e avaliação.
- `2026-12-21` — App: fotos do pedido (`QUOTE-03`, `QUOTE-08`): galeria pelo seletor do sistema, redução e JPEG no aparelho, anexar, ver e remover antes do aceite; o negócio escolhido só vê. `test/request-photos.test.tsx`; o mesmo componente de envio foi conferido no emulador com foto de produto. Seguem abertos o áudio de 2 minutos, a variante de 320 px e os eventos restantes de `QUOTE-08`.
- `2026-12-21` — Decisão do usuário: não haverá áudio na plataforma; esse tipo de troca acontece pelo WhatsApp (ADR 0021). `AC-02`, `QUOTE-03` e o escopo passam a tratar só de fotos. `AC-02` marcado: limite, posse e URL curta em `request-attachments.test.ts` e remoção de EXIF/GPS em `media.test.ts`. `QUOTE-03` segue aberto pela variante de 320 px.
- `2026-12-21` — `QUOTE-03` marcado: nova variante `request_320` (fotos antigas seguem só com 720/1280) e correção do reenvio, que respondia “limite atingido” ao repetir a terceira foto. Evidências: `request-attachments.test.ts` (reenvio, variantes, limite, posse), `media.test.ts` (tipo real, tamanho, EXIF) e `make validate`.
- `2026-12-21` — `QUOTE-09`, retenção: as fotos de pedido nunca eram apagadas. A varredura de retenção agora remove arquivos, variantes e vínculo 90 dias após o pedido concluído, recusado, cancelado ou expirado (DATABASE_SCHEMA §9.2), com auditoria; contestação sem decisão segura as fotos. Evidência: `retention.test.ts`. Foto ou comprovante enviado e nunca usado sai após 1 dia. `QUOTE-09` segue aberto.
- `2026-12-22` — `QUOTE-01`: faltava a FK composta do aceite (DATABASE_SCHEMA §4.6); migration `0042` a cria e `service-requests.test.ts` prova que proposta de outro pedido é recusada pelo banco. Marcados também `QUOTE-08`, `QUOTE-09` e `AC-08` (telas e testes já existentes: `request-attachments.test.ts`, `retention.test.ts`, `service-requests.test.ts`, `open-requests.test.ts`, telas web/app; gates completos).
- `2026-12-22` — Todos os critérios desta task estão marcados. Ela segue `in_progress` porque há dependências ainda não concluídas (`TASK-004`, `TASK-022` e as que derivam delas), presas a verificação em aparelho real e leitor de tela.
- `2026-12-22` — Encerrada por decisão do usuário: o que depende de produção, contas, aparelhos ou decisão dele foi para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md). Gates e `make test-queue` verdes no código commitado.

## Evidências de conclusão

Testes automatizados e quality gates de `2026-12-22` (build, lint, typecheck, testes, schema, fronteiras, segredos e fila com Redis real). Sem validação em aparelho ou staging: ver `TASK-034`.
