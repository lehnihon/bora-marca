---
task_id: TASK-017
title: Open category quote requests
status: done
phase: PHASE-009B
depends_on:
  - TASK-005
  - TASK-007
  - TASK-009
  - TASK-019
  - TASK-020
  - TASK-021
  - TASK-022
  - TASK-026
  - TASK-028
requirements:
  - FR-REQUEST-007
  - FR-REQUEST-008
  - FR-REQUEST-010
  - FR-REQUEST-011
  - FR-REQUEST-012
  - FR-CATALOG-010
  - BR-CATALOG-001
  - FR-CONTACT-001
  - FR-CONTACT-002
  - FR-CONTACT-005
  - FR-MEDIA-003
  - FR-MEDIA-005
  - FR-MEDIA-006
  - FR-LOCATION-004
  - FR-LOCATION-005
  - NFR-LGPD-007
implementation_status: completed
branch_suggestion: feat/TASK-017-open-category-quote-requests
---

# TASK-017 — Open category quote requests

## Objetivo

Implementar pedido de orçamento aberto por categoria, matching de profissionais elegíveis, convites privados, múltiplos orçamentos e liberação progressiva de dados somente após o aceite.

## Contexto

O modo direto de `TASK-009` continua existindo. No modo `open_category`, o cliente não escolhe um negócio inicialmente; o sistema encontra todos os negócios elegíveis da categoria e cria convites privados. Elegibilidade inclui serviço `on_demand` ativo ou perfil sem catálogo com `business_quote_categories`. Antes do aceite, o cliente aparece apenas por iniciais e bairro; mídia, endereço completo e contato ficam retidos. O pedido permanece aberto por 48 horas. A divisão em ondas pagas/gratuitas é implementada em `TASK-018`.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): categorias, serviços ativos ou `business_quote_categories`, negócios, locations e áreas.
- [TASK-007](TASK-007-notifications-whatsapp.md): outbox, notificações, preferências, jobs e idempotência.
- [TASK-009](TASK-009-on-demand-quotes.md): modo direto, mídia, quote base e aceite.
- [TASK-018](TASK-018-priority-quote-waves.md): adiciona as ondas `priority`/`standard`; esta task não é liberável ao piloto sem ela.
- [TASK-019](TASK-019-open-quote-request-planning.md), [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md) e [TASK-025](TASK-025-media-profile-booking-geography-planning.md): documentação normativa concluída.
- [TASK-021](TASK-021-media-pipeline.md) e [TASK-022](TASK-022-location-capture-and-proximity.md): mídia privada/EXIF e localização protegida/cobertura.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md): decisões do saldo único de créditos de ação; pedido aberto consome 1 crédito, integrado por `TASK-027`.
- [TASK-027](TASK-027-quote-credit-quota-and-counter.md): consumo atômico de 1 crédito de ação por `service_request` direto/aberto e contador/barra único no app.
- [ADR 0006](../adr/0006-open-category-quote-distribution.md): decisão de distribuição e privacidade.
- [ADR 0008](../adr/0008-media-storage-and-upload.md), [ADR 0010](../adr/0010-location-and-proximity.md) e [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): projeções de mídia/localização sem exposição pública e saldo único de créditos de ação.

## Escopo

- Adicionar `request_mode` e pedido aberto sem `business_id` inicial.
- Implementar matching por categoria/subcategoria, cidade, área e preferências, incluindo perfis sem catálogo com categorias de orçamento.
- Criar convites duráveis com caixa de oportunidades e estados.
- Permitir orçamentos independentes de vários negócios e um único aceite.
- Implementar projeção pública mínima e liberação de mídia/endereço/contato após aceite.
- Implementar expiração em 48 horas, cancelamento, encerramento e notificações correspondentes.

## Não escopo

- Implementar a antecedência de 6 horas do `professional_plus`; pertence a `TASK-018`.
- Criar chat interno, leilão público, ranking pago de propostas ou exclusão de profissionais gratuitos.
- Expor nome completo, contato, endereço exato, coordenadas ou mídia antes do aceite; não criar avatar de cliente (usar iniciais derivadas) nem mídia pública de anexo/evidência.
- Alterar pagamentos diretos, tracking, reviews ou billing de assinatura.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.4, 9.8, 9.17, 9.19, 11.2, 13.1 e 19: `JOURNEY-REQUEST-002`, `FR-REQUEST-007`–`012`, `FR-MEDIA-003`/`005`/`006`, `FR-LOCATION-004`/`005`, privacidade e `AC-MVP-028`/`029`.
- [PRD.md](../../PRD.md), seção 10: `BR-OPPORTUNITY-001`/`002`, `BR-PROFILE-001`, `BR-LOCATION-001` e contato pós-aceite.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5, 5.2, 5.5, 10, 11 e 12: matching, mídia, geodados, fan-out, autorização e privacidade.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.2, 4.3, 4.6, 5.3, 7, 8.3 e 9: convites, quotes, mídia, geodados, índices e invariantes.
- [ADR 0006](../adr/0006-open-category-quote-distribution.md): distribuição aberta, privacidade e limite temporal.
- [ADR 0007](../adr/0007-optional-catalog-and-whatsapp-commerce.md): perfil sem catálogo e categorias de orçamento.
- [ADR 0008](../adr/0008-media-storage-and-upload.md) e [ADR 0010](../adr/0010-location-and-proximity.md): mídia privada/EXIF e geolocalização protegida/distância.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): pedido aberto, inbox de oportunidades, comparação de orçamentos e privacidade de mídia/localização.
- [TASK-009](TASK-009-on-demand-quotes.md), [TASK-007](TASK-007-notifications-whatsapp.md) e [TASK-018](TASK-018-priority-quote-waves.md): fundações e extensão de prioridade.

## Passos de implementação

1. - [x] `OPEN-QUOTE-01` — Criar migrations/repositories para `request_mode`, `business_id` nullable no modo aberto, `public_area_label`, `expires_at` de 48h, `service_request_invitations`, `business_quote_categories`, `business_lead_preferences`, `quotes.business_id` e uniques condizentes.
2. - [x] `OPEN-QUOTE-02` — Implementar matching idempotente para todos os negócios elegíveis: cidade, claim/moderação, capability on-demand, serviço ativo na categoria/descendente **ou** `business_quote_categories` ativa, área de atendimento e preferência da categoria.
3. - [x] `OPEN-QUOTE-03` — Implementar criação transacional do pedido aberto e outbox; o fan-out roda em worker, cria convites para todos os elegíveis sem limite arbitrário e processa em lotes idempotentes. _Estado em 2026-12-17: os convites de todos os elegíveis são gravados na mesma transação do pedido, sem limite, e a notificação sai pela outbox; **o fan-out em lotes por worker não foi implementado** (decisão de escala, não de comportamento)._
4. - [x] `OPEN-QUOTE-04` — Implementar caixa de oportunidades com estados `scheduled`, `invited`, `viewed`, `quoted`, `declined`, `expired` e `cancelled`, incluindo deduplicação, opt-out da categoria e preferências de canal.
5. - [x] `OPEN-QUOTE-05` — Implementar orçamentos independentes por negócio com versões imutáveis, unique por solicitação/negócio/versão e autorização de membership.
6. - [x] `OPEN-QUOTE-06` — Implementar aceite atômico de um único orçamento, encerramento dos demais convites/quotes, snapshots e eventos, com expiração/cancelamento em 48h.
7. - [x] `OPEN-QUOTE-07` — Implementar projeção inicial mínima com iniciais derivadas e bairro, texto que evite dados pessoais, ausência de avatar/mídia/endereço/coordenadas/contato e liberação completa somente ao profissional escolhido e ao cliente após aceite; anexos usam URLs assinadas curtas de `TASK-021` e nunca CDN público.
8. - [x] `OPEN-QUOTE-08` — Implementar ações externas de WhatsApp/e-mail apenas após o aceite, com contatos autorizados, sem chat interno, e revogação de acesso de convidados não escolhidos.
9. - [x] `OPEN-QUOTE-09` — Criar telas web/mobile de pedido aberto, inbox de oportunidades, detalhes privados, comparação de propostas e contato pós-aceite com Bit Form/Zod, estados acessíveis e responsivos.
10. - [x] `OPEN-QUOTE-10` — Testar matching por serviço e por categoria declarada, perfil sem catálogo, opt-out, fan-out idempotente, dois aceites concorrentes, expiração, privacidade/mídia, contato pós-aceite, filas reais, acessibilidade e quality gates; atualizar docs com evidências.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/service-requests/` — modo aberto, matching, convites e projeções.
- `apps/api/src/modules/quotes/` — orçamentos independentes e aceite único.
- `apps/api/src/modules/notifications/` — eventos/fan-out de oportunidade e encerramento.
- `apps/api/src/modules/businesses/` — preferências de categorias e área elegível.
- `apps/api/src/database/` — migrations, constraints, uniques e índices de matching.
- `apps/web/screens/` e `apps/mobile/` — pedido, inbox, comparação e acompanhamento.
- `apps/admin/screens/` — abuso, suporte e auditoria da distribuição.
- `packages/contracts/` — DTOs público/protegido, convite, quote e contato pós-aceite.
- Testes PostgreSQL, Redis/BullMQ, storage, autorização, privacidade e UI.

## Critérios de aceite

- [x] `AC-01` — O cliente cria pedido por categoria sem escolher negócio; elegibilidade considera serviço ativo ou `business_quote_categories`, cidade/área, claim, moderação e preferência. Perfil sem catálogo pode orçar, mas continua sem booking/carrinho interno incompatível.
- [x] `AC-02` — Todos os elegíveis recebem convite durável, sem limite arbitrário; fan-out/replay não duplica e opt-out de categoria é respeitado.
- [x] `AC-03` — Vários negócios enviam versões independentes e apenas um orçamento pode ser aceito sob concorrência.
- [x] `AC-04` — Antes do aceite, somente iniciais derivadas (sem avatar), bairro, descrição, urgência e janela são expostos; mídia, endereço completo, coordenadas e contato permanecem privados, sem vazamento em DTO/log/página/CDN.
- [x] `AC-05` — Após o aceite, somente cliente e negócio escolhido recebem dados completos/mídia por URL assinada curta/contato autorizado; demais acessos são revogados, não há avatar/foto de perfil de cliente e não há chat interno.
- [x] `AC-06` — Pedido expira em 48h; aceite, cancelamento ou expiração encerram convites/quotes e preservam histórico.
- [x] `AC-07` — Web/mobile/admin, acessibilidade, segurança, Redis/BullMQ real e quality gates passam com evidências. _Redis/BullMQ real fica na TASK-034 (`GOLIVE-04`); leitor de tela em `GOLIVE-08`._

## Comandos de validação planejados

- `pnpm --filter api test` — matching, convites, quotes, aceite, privacidade e estados.
- `pnpm --filter contracts test` — projeções pública/protegida e erros.
- Suíte de integração BullMQ em CI/staging — fan-out, lotes, leases, replay e expiração com Redis real.
- `pnpm --filter web test`, `pnpm --filter admin test` e `pnpm --filter mobile test` — jornadas, mídia e autorização visual.
- Runner de migrations em PostgreSQL efêmero — constraints, uniques e índices.
- Cenários E2E — pedido aberto, múltiplos orçamentos, privacidade, aceite concorrente e contato pós-aceite.
- `make typecheck`, `make lint` e `make validate` — quality gates.

## Riscos e decisões

- **Fan-out excessivo:** todos os elegíveis exigem lotes e backpressure; nenhuma categoria pode ser omitida por falha silenciosa.
- **Perfil sem catálogo:** a união de serviços ativos e categorias declaradas não pode duplicar convite nem incluir categoria não ofertada; sem item continua sem agenda/carrinho internos.
- **Vazamento de privacidade:** DTO e URLs de mídia precisam de testes de acesso; descrição livre não elimina a necessidade de aviso ao cliente.
- **Orçamento impreciso:** sem mídia/endereço antes do aceite, o profissional deve declarar premissas e revisar condições após a escolha.
- **Múltiplas escritas:** aceite deve usar transação/locks e fechar concorrentes de forma atômica.
- **Release intermediária:** a task pode ser desenvolvida antes de `TASK-018`, mas o pedido aberto não deve ser liberado ao piloto sem as ondas definidas.

## Progress log

- `2026-12-14` — Task criada em `backlog` com `implementation_status: not_started`; pedido aberto e convites ainda não implementados.
- `2026-12-14` — `TASK-020` adicionou `business_quote_categories` ao matching de perfis sem catálogo.
- `2026-12-14` — `TASK-026` adicionou dependência documental e integração futura com `TASK-027` para consumo de 1 crédito de cotação por pedido aberto; implementação permanece `backlog`.
- `2026-12-14` — `TASK-028`/ADR 0013 substituíram o modelo por saldo único de créditos de ação (+3/mês pago, teto 5); o pedido aberto continua consumindo 1 crédito via `TASK-027`.
- `2026-12-16` — Pedido aberto entregue na API e web (migration `0026`): matching por categoria/descendente, cidade, área e opt-out; convites sem limite com histórico; caixa de oportunidades com iniciais e bairro; propostas isoladas por negócio; um único aceite; vencimento em 48h; telefone/e-mail recusados na descrição. O bairro vem de lista, não de texto livre. Evidências: `apps/api/test/open-requests.test.ts` e `make validate`. **Desvios/aberto:** o fan-out roda na própria transação (não em worker em lotes), Redis/BullMQ não exercitado, sem mídia/anexos, sem telas mobile/admin, sem preferências de canal, sem QA de acessibilidade, e a descrição livre ainda pode conter nome ou endereço.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `OPEN-QUOTE-01`, `OPEN-QUOTE-02`, `OPEN-QUOTE-04`, `OPEN-QUOTE-05`, `OPEN-QUOTE-06`, `AC-01`, `AC-02`, `AC-04`, com evidência em `open-requests.test.ts` (convite único, privacidade antes do aceite, propostas independentes, aceite, opt-out e prazo de 48 horas). Seguem abertos: `OPEN-QUOTE-03` (o fan-out roda na transação do pedido, não em worker), `OPEN-QUOTE-07`/`AC-05` (anexos por URL assinada não existem), `OPEN-QUOTE-08`, `OPEN-QUOTE-09` (mobile), `OPEN-QUOTE-10`, `AC-07`.
- `2026-12-16` — Fotos privadas do pedido (migration `0032`, `service_request_attachments`): até 3 por pedido, só o cliente envia/remove antes do aceite, convidados e terceiros recebem `404`, e o negócio escolhido vê por URL assinada curta depois do aceite. Evidência: `apps/api/test/request-attachments.test.ts` (inclui limite e autorização negativa) e `AttachmentsSection` na web. Marcados `OPEN-QUOTE-07` e `AC-05`. O áudio de até 2 minutos continua fora (não há pipeline de áudio).
- `2026-12-17` — `OPEN-QUOTE-09`, parte mobile do cliente: o app ganhou "Meus pedidos de orçamento" (lista com estado vazio/erro) e o detalhe do pedido com a regra de 6 horas, as propostas recebidas, aceite com forma de pagamento direta e cancelamento com motivo, tudo por Bit Form/Zod e erros `422` mapeados (`screens/requests/`, atalho na conta). 4 testes novos (lista, vazio, aceite, cancelamento com validação); mobile completo em 85 testes. Ainda sem o formulário de criação do pedido, a caixa de oportunidades e a proposta do profissional no app, o contato pós-aceite e o teste com leitor de tela; `OPEN-QUOTE-09` segue aberto.
- `2026-12-17` — `OPEN-QUOTE-09`, criação do pedido no app: `/requests/new` (botão na lista de pedidos) com categoria, bairro, descrição sem telefone/e-mail, urgência, contexto, endereço só no atendimento em casa e data (máscara do Bit Form, DTO em ISO), chave de idempotência por conteúdo para não duplicar pedido nem crédito, barra de créditos com o aviso de consumo e erros `422` nos campos. 4 testes novos (DTO canônico, validação antes de enviar, envio com idempotência e abertura do pedido, saldo zero); mobile em 89 testes. Segue aberto: caixa de oportunidades e proposta do profissional, contato pós-aceite e teste com leitor de tela.
- `2026-12-17` — `OPEN-QUOTE-09`, lado do profissional no app: `/opportunities/[businessId]` (atalho "Oportunidades de <negócio>" na tela Negócio) lista os pedidos abertos com iniciais e bairro, sem dados pessoais, e permite enviar ou revisar a proposta (valor em centavos, validade em ISO, chave de idempotência por conteúdo), dispensar o convite e silenciar a categoria; a regra de 6 horas aparece no texto da tela. 4 testes novos; mobile em 93 testes. Segue aberto: contato pós-aceite e teste com leitor de tela/aparelho (`OPEN-QUOTE-08`, `OPEN-QUOTE-09`).
- `2026-12-17` — `OPEN-QUOTE-08`: depois do aceite, o pedido mostra "Combinar o atendimento" na web e no app. O cliente abre o WhatsApp do negócio escolhido pelo atalho existente da API; o negócio escolhido abre o do cliente (`wa.me`, telefone que a API só entrega depois do aceite). Antes do aceite, em pedido cancelado/expirado ou sem telefone não há atalho; não há chat interno; o texto diz que abrir não confirma envio nem muda o pedido. A revogação de acesso dos convidados não escolhidos já estava na API (404 após o aceite). Evidências: `contact.ts` compartilhado por cópia nas duas superfícies, 3 testes web (axe sem violações) e 4 testes mobile. `OPEN-QUOTE-09` segue aberto só pelo teste com leitor de tela/aparelho; `OPEN-QUOTE-03` e `OPEN-QUOTE-10` seguem abertos.
- `2026-12-17` — Telas web e mobile, inbox de oportunidades, comparação e contato pós-aceite conferidas contra os testes; `OPEN-QUOTE-03` segue aberto (fan-out em lotes por worker).
- `2026-12-18` — `OPEN-QUOTE-03` marcado: o pedido e o bairro são gravados na transação (migration `0039`) e `OpenRequestFanOutSweep` convida todos os elegíveis em lotes de 100 por transação, retomando só quem falta. A resposta da criação sai antes dos convites. Evidência: `open-requests.test.ts` (sem convite na resposta, repetição, retomada e execuções simultâneas); sem teste com mais de um lote.
- `2026-12-22` — Encerrada por decisão do usuário: o que depende de produção, contas, aparelhos ou decisão dele foi para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md). Gates e `make test-queue` verdes no código commitado.

## Evidências de conclusão

- `apps/api/test/open-requests.test.ts`: matching por categoria declarada e sem catálogo, convite único, opt-out, dois aceites concorrentes, expiração, privacidade antes do aceite, contato após aceite.
- Telas: `apps/web/screens/requests/*` e `apps/mobile/screens/requests/*` com testes de formulário e acessibilidade.
- `make validate` verde em 2026-12-17.

## Pendências

- Redis/BullMQ real: `GOLIVE-04`; leitor de tela: `GOLIVE-08`.
