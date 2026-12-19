---
task_id: TASK-010
title: Product orders
status: in_progress
phase: PHASE-010
depends_on:
  - TASK-005
  - TASK-007
  - TASK-020
requirements:
  - FR-ORDER-001
  - FR-ORDER-002
  - FR-ORDER-003
  - FR-ORDER-004
  - FR-ORDER-005
  - FR-ORDER-006
  - FR-ORDER-007
  - FR-ORDER-008
  - FR-ORDER-009
  - FR-ORDER-010
  - FR-CATALOG-004
  - FR-CATALOG-011
  - FR-CONTACT-006
  - BR-CART-001
  - BR-PRICE-001
  - FR-PAYMENT-001
  - FR-PAYMENT-002
  - FR-PAYMENT-003
  - FR-PAYMENT-004
implementation_status: in_progress
branch_suggestion: feat/TASK-010-product-orders
---

# TASK-010 — Product orders

## Objetivo

Implementar carrinho de fornecedor único com WhatsApp como finalização principal e pedido interno opcional quando todos os itens têm total calculável, preservando snapshots, antecedência, retirada/entrega e estados.

## Contexto

Um `orders` pertence a um cliente e a um negócio, com moeda única e valores inteiros em minor units. O carrinho é efêmero e termina preferencialmente em uma mensagem WhatsApp com itens, opções, quantidades, observações e preços apenas quando conhecidos; `cart_handoff` não cria order, reserva, review ou pontos.

O pedido interno é uma ação secundária oferecida apenas quando todos os itens/opções têm preço efetivo calculável. Nesse caminho, o servidor recalcula produtos, opções, disponibilidade, taxa e total; o cliente nunca fornece um total confiável. Cada adicional é unitário e o snapshot impede alterações retroativas pelo catálogo. Itens `from`/`range`/`on_request` permanecem no WhatsApp como valor a confirmar.

`preorder` exige antecedência, corte, capacidade e data válida no pedido interno. Retirada e entrega possuem ramos diferentes; `out_for_delivery` não é obrigatório para pickup. Pagamento e devolução ocorrem diretamente entre as partes. `out_for_delivery` poderá acionar tracking consentido somente em `TASK-012`.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): produtos, opções, locations, fulfillment, service areas e disponibilidade de catálogo.
- [TASK-007](TASK-007-notifications-whatsapp.md): outbox e eventos `order.*`.
- Contratos de pagamento/desconto e migrations transversais devem ser coordenados com `TASK-008` e `TASK-009` quando houver trabalho paralelo.

## Escopo

- Implementar carrinho de um fornecedor, validação de troca, mensagem WhatsApp e fallback de cópia.
- Implementar pedido interno idempotente somente quando todos os itens/opções têm total calculável.
- Implementar itens/opções com snapshots, cálculo server-side e validação de preorders.
- Implementar confirmação, expiração, preparo, pickup/delivery, cancelamento e conclusão/disputa.
- Registrar método/status direto e condições sem processar valores.
- Criar jornadas web/mobile, handoff e notificações, com testes de cálculo, estados e concorrência.

## Não escopo

- Misturar fornecedores ou moedas no carrinho/pedido.
- Implementar gestão completa de estoque/insumos, rotas, preço dinâmico ou engine ampla de promoções.
- Processar pagamentos/devoluções, guardar instrumentos financeiros ou alterar estado por pagamento informado.
- Implementar tracking, reviews, pontos ou benefícios nesta task.
- Criar chat ou tratar abertura do WhatsApp como pedido confirmado; após um pedido interno existir, suas ações continuam na plataforma.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.2, 9.5, 11.3, 13.1 e 19: `JOURNEY-ORDER-001`, `FR-ORDER-001`–`010`, `FR-CATALOG-004`/`011`, `FR-CONTACT-006` e `AC-MVP-033`.
- [PRD.md](../../PRD.md), seções 9.7, 13.2 e 14: pagamento direto, `BR-PRICE-001`, `BR-CART-001` e eventos `order.*`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 10.5, 11, 12 e 14: handoff, dinheiro, idempotência, privacidade e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.4, 4.7, 5.4, 8.4 e 10.3: produtos, preços, pedidos, totais, estados e casos obrigatórios.
- [ADR 0003](../adr/0003-form-validation.md): carrinho, fulfillment e erros de formulário.
- [ADR 0007](../adr/0007-optional-catalog-and-whatsapp-commerce.md): carrinho WhatsApp-first e pedido interno condicional.
- [TASK-005](TASK-005-business-catalog-discovery.md) e [TASK-007](TASK-007-notifications-whatsapp.md): dependências consumidas.
- [ROADMAP](../ROADMAP.md), `PHASE-010`: critério de saída.

## Passos de implementação

1. - [x] `ORDER-01` — Definir o contrato do carrinho de um único `business_id`, com decisão explícita ao trocar fornecedor, resumo e mensagem WhatsApp-first, fallback de cópia/compartilhamento e ausência de tabela de carrinho persistente.
2. - [x] `ORDER-02` — Criar migrations/repositories para o pedido interno (`orders`, `order_items`, `order_item_options` e histórico), com `order_number` não previsível, snapshots, totais inteiros, idempotency key, `version`, FKs e índices; usar o enum canônico `direct_payment_method`.
3. - [x] `ORDER-03` — Implementar recálculo server-side do pedido interno apenas com itens/opções de preço efetivo, validando quantidade, disponibilidade, min/max, `line_total_minor`, subtotal, taxa, desconto autorizado, total e moeda única.
4. - [x] `ORDER-04` — Implementar validação de `preorder` por antecedência, horário de corte, capacidade e data, além de `expires_at`, somente no caminho de pedido interno.
5. - [ ] `ORDER-05` — Implementar intenção de `pickup`/`delivery` no carrinho e validação completa no pedido interno; delivery exige endereço privado, área, taxa e previsão, enquanto retirada não recebe endereço nem `out_for_delivery`. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-15`)._
6. - [x] `ORDER-06` — Implementar pedido interno em `pending_provider`, confirmação/rejeição/expiração idempotentes e congelamento de nomes, preços, preparo, endereço e totais; nunca criar order a partir do clique de WhatsApp.
7. - [x] `ORDER-07` — Implementar preparo e ramos `ready_for_pickup`/`ready_for_delivery -> out_for_delivery`, conclusão/contestação, cancelamento e ciência do fornecedor/suporte para o pedido interno existente.
8. - [ ] `ORDER-08` — Criar UI de carrinho com prévia da mensagem, preços conhecidos/“a confirmar”, CTA WhatsApp e cópia para URL longa; oferecer “Registrar pedido” somente com total calculável, com Bit Form/Zod, acessibilidade e eventos `order.*` apenas no caminho interno. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
9. - [x] `ORDER-09` — Implementar método/status direto declarativo e testar troca de fornecedor, itens sem preço, WhatsApp handoff, fallback de cópia, opções, preços fixos, quantidades/capacidade concorrentes, cálculos, prazos, estados, retries e acesso cruzado; executar quality gates.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/orders/` — carrinho, pedidos, cálculo, fulfillment e estados.
- `apps/api/src/modules/notifications/` — eventos `order.*`.
- `apps/api/src/database/` — migrations, constraints, snapshots e índices.
- `apps/web/screens/`, `apps/mobile/` e `lib/` — carrinho, builder da mensagem WhatsApp, cópia/fallback, pedido interno e acompanhamento.
- Área de fornecedor em web/mobile — confirmação, preparo e entrega/retirada.
- `apps/admin/screens/` — cancelamento excepcional/disputa com auditoria.
- `packages/contracts/` — DTOs de carrinho, itens, opções, totais e estados.
- Testes PostgreSQL, HTTP, fila e UI — cálculo e jornada integral.

## Critérios de aceite

- [x] `AC-01` — Carrinho nunca mistura fornecedores; trocar exige decisão explícita e retries não duplicam pedido.
- [x] `AC-02` — No pedido interno com total calculável, o servidor recalcula preços/opções/totais em minor units, com adicionais unitários e snapshots imutáveis; itens `from`/`range`/`on_request` não habilitam esse caminho.
- [x] `AC-03` — Preorders rejeitam data fora de antecedência/corte/capacidade, e confirmação/rejeição respeita `expires_at` sob concorrência.
- [ ] `AC-04` — Delivery valida endereço, área, taxa e previsão; pickup segue ramo próprio sem `out_for_delivery`. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-15`)._
- [x] `AC-05` — Cancelamento e conclusão seguem ator/motivo/data; rejeitado, expirado ou cancelado nunca vira `completed` por transição comum.
- [x] `AC-06` — Método e estado de pagamento são independentes da execução, sem gateway/split/custódia ou dados sensíveis; migrations e contracts usam o mesmo enum canônico `direct_payment_method` com `pix`, `cash`, `provider_card_machine` e `other_direct`.
- [x] `AC-07` — Eventos críticos são idempotentes e falha de canal não impede acompanhar ou atualizar o pedido.
- [ ] `AC-08` — Testes de cálculo, concorrência, estados, autorização e quality gates passam com PostgreSQL/Redis real quando aplicável.
- [x] `AC-09` — O carrinho de fornecedor único gera mensagem WhatsApp com itens/opções/quantidades, preços somente quando conhecidos e “a confirmar” para os demais; URL longa tem cópia; clique não cria order/reserva/review/pontos.
- [x] `AC-10` — “Registrar pedido” só aparece com todos os itens calculáveis e cria `orders` com estados/snapshots; carrinhos com qualquer item não calculável exibem apenas WhatsApp e não enviam `order.*`.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — cálculo, estados, autorização e concorrência.
- `pnpm --filter contracts test` — DTOs de itens/opções/totais e serialização.
- `pnpm --filter web test` e `pnpm --filter mobile test` — carrinho, fulfillment e acompanhamento.
- Suíte de integração BullMQ em CI — expiração/eventos com Redis real.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations em PostgreSQL efêmero — constraints, uniques e snapshots.
- Testes concorrentes de capacidade/confirmação — evidência de ausência de dupla promessa indisponível.

## Riscos e decisões

- **Persistência de carrinho:** o schema não prevê tabela específica; o carrinho é efêmero e o handoff não cria order. Persistência adicional exige atualização controlada.
- **Preço de referência:** `from`/`range`/`on_request` não podem virar cobrança estimada ambígua nem zero; pedido interno exige total calculável, normalmente item `fixed` com opções numéricas.
- **WhatsApp como prova:** abrir/gerar mensagem não confirma envio, leitura, pedido, reserva ou pagamento; não criar estado, review ou pontos por clique.
- **Método direto canônico:** todas as migrations e contracts de engajamento devem compartilhar `direct_payment_method` com exatamente `pix`, `cash`, `provider_card_machine` e `other_direct`, sem dados de gateway; mudanças comuns mantêm dono único e testes de contrato/migration.
- **Capacidade e prazo:** checagens sem transação podem prometer data indisponível; testes concorrentes são obrigatórios.
- **Devolução:** `reported_refunded` é declaração, não movimentação financeira nem garantia; disputas preservam histórico separado.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum carrinho, pedido ou cálculo foi implementado.
- `2026-12-14` — `TASK-020` definiu WhatsApp como finalização principal e pedido interno condicional a total calculável.
- `2026-12-16` — Entregues carrinho com mensagem WhatsApp e cópia (só na web) e pedido interno **para retirada**: migration `0023`, módulo `apps/api/src/modules/orders/`, expiração, eventos `order.*` e telas de acompanhamento. Total recalculado no servidor; antecedência, corte do mesmo dia e capacidade diária validados sob lock. Evidências: `apps/api/test/orders.test.ts` (PostgreSQL real, inclui capacidade concorrente), `order-pricing.test.ts`, `apps/web/test/cart.test.ts`, `make validate` e percurso no navegador a 320 px. Em aberto: pedido interno com entrega (não há configuração de área, taxa e previsão; `AC-04`), decisão explícita ao trocar de fornecedor (o carrinho se perde ao sair da página), ciência/suporte no cancelamento após preparo pelo cliente, reversão pelo admin, telas mobile, retenção de telefone/observações e teste com Redis. Condições: `discount_minor` fica sempre zero.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `ORDER-02`, `ORDER-03`, `ORDER-06`, `ORDER-07`, com evidência em `orders.test.ts` (recálculo no servidor, capacidade simultânea, chave idempotente, fluxo até a retirada, recusa e expiração). Seguem abertos: `ORDER-01`, `ORDER-04`, `ORDER-05`, `ORDER-08`, `ORDER-09` e os critérios `AC-01`, `AC-03`, `AC-04`, `AC-07`, `AC-08`, `AC-10` (antecedência, corte, taxa e área de entrega e a troca de fornecedor no carrinho não têm teste próprio; Redis real em CI).
- `2026-12-17` — Carrinho, antecedência e prazo de resposta. (1) Web: o carrinho passou a viver num store em memória (`screens/orders/cart-store.ts`), de um fornecedor por vez, que sobrevive à navegação dentro do app e some ao recarregar; sem storage do navegador nem tabela. Adicionar item de outro negócio não muda nada até a pessoa decidir no diálogo "Trocar de negócio?" (esvaziar e adicionar, ou manter o atual), e o pedido registrado esvazia o carrinho. (2) API, defeito encontrado e corrigido: depois de `expires_at`, o negócio ainda conseguia confirmar ou recusar até a varredura rodar; agora `confirm`/`reject` somem das ações e retornam 409 já no prazo vencido, e a varredura segue expirando o pedido (`order-lifecycle.ts`, `order.service.ts`). (3) Testes novos em `orders.test.ts` com PostgreSQL real: antecedência do item (recusa e aceite), maior entre antecedência e preparo de todos os itens, corte do mesmo dia sem fechar os dias seguintes, confirmação/recusa após o prazo e confirmação concorrente com a varredura (um só estado final); mais 1 unitário e 6 de web (carrinho e diálogo). O teste do prazo foi verificado falhando sem a correção. Marcados: `ORDER-01`, `ORDER-04`, `AC-01`, `AC-03`. Seguem abertos: entrega (`ORDER-05`/`AC-04`: não há configuração de área, taxa e previsão, decisão de produto pendente), telas mobile do carrinho (`ORDER-08`), `ORDER-09`, `AC-07`, `AC-08` (Redis em CI), `AC-10`.
- `2026-12-18` — `ORDER-08`, app: produtos do negócio (a partir da busca), carrinho de um fornecedor por vez com a decisão explícita de troca, mensagem de WhatsApp com prévia e compartilhar/copiar, "Registrar pedido" só com total calculável, lista de pedidos de quem compra e do negócio, detalhe com as ações e aviso que abre o pedido. Evidência: `apps/mobile/test/orders.test.tsx` e Jest. Sem teste em emulador nem leitor de tela; por isso `ORDER-08` segue aberto (`GOLIVE-08`).
- `2026-12-18` — Marcados `ORDER-09`, `AC-07` e `AC-10`: `orders.test.ts` (falha de envio não impede atualizar, repetição não publica evento, item sem preço não vira pedido nem evento, pagamento só declarado e negado a estranho), `whatsapp-form.test.tsx` (cópia e falha da cópia), além de `cart.test.ts` e `mobile/test/orders.test.tsx` (troca de fornecedor, total calculável). Abertos: `ORDER-05`/`AC-04` (entrega, decisão de produto), `ORDER-08` (aparelho e leitor de tela) e `AC-08` (fila real).
- `2026-12-18` — App no emulador Android: produto com variação obrigatória, pedido para retirada e confirmação pelo negócio. A aba Negócios passou a agrupar as ações por negócio.

## Evidências de conclusão

Não preenchida. Serão necessários contratos/migrations, testes de totais/prazos/estados, telas, eventos e quality gates. Nenhum pedido ou pagamento processado está disponível.
