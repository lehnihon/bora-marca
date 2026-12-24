---
task_id: TASK-039
title: Unified catalog items
status: done
phase: PHASE-001L
depends_on:
  - TASK-005
  - TASK-010
requirements:
  - FR-CATALOG-002
  - FR-CATALOG-004
implementation_status: done
branch_suggestion: refactor/TASK-039-unified-catalog-items
---

# TASK-039 — Unified catalog items

## Objetivo

Substituir serviços e produtos por um único "Item" em banco, API, web, app e admin ([ADR 0024](../adr/0024-unified-catalog-items.md)).

## Contexto

Pedido do usuário em `2026-12-23` ao testar o cadastro do catálogo.

## Dependências

[TASK-005](TASK-005-business-catalog-discovery.md) e [TASK-010](TASK-010-product-orders.md).

## Escopo

- Tabela `items` com ação `book`, `quote` ou `order`, migration preservando dados e API única.
- Cadastro único no web e no app; agenda, orçamento, carrinho, promoções, fotos e busca ajustados.

## Não escopo

Variações, entrega, preparo, encomenda, capacidade e disponibilidade do produto (removidos).

## Passos de implementação

1. - [x] `STEP-01` — Contratos compartilhados.
2. - [x] `STEP-02` — Schema e migration.
3. - [x] `STEP-03` — API e testes.
4. - [x] `STEP-04` — Web.
5. - [x] `STEP-05` — Mobile e admin.
6. - [x] `STEP-06` — Documentação e validação.

## Critérios de aceite

- [x] `AC-01` — O profissional cadastra qualquer oferta em um único formulário.
- [x] `AC-02` — A migration preserva itens, fotos, agendamentos, pedidos e promoções.
- [x] `AC-03` — Autorização negativa, preço "sob consulta" e pedido só com preço fixo seguem testados.
- [x] `AC-04` — `make validate` e `make test-queue` passam.

## Progress log

- `2026-12-23` — Criada com plano aprovado pelo usuário.
- `2026-12-23` — Implementada em contratos, banco, API, web, mobile e admin; documentação atualizada.
- `2026-12-23` — `AC-02` aberto: a migration foi conferida numa cópia do banco local (itens, agendamentos e promoção preservados), mas a cópia não tinha fotos, pedidos com opções nem promoção ligada a item. Conferência em aparelho/emulador pendente.
- `2026-12-23` — `AC-02` fechado. Banco descartável migrado até `0045`, com dados sintéticos, e depois `0046`: serviços e produtos viraram itens (slug e categoria repetidos ganharam sufixo; produto indisponível virou rascunho), opções do pedido entraram no nome com o total preservado, e fotos, promoções e vínculo com a equipe seguiram o item. Agendamentos já tinham sido conferidos na cópia do banco local.
- `2026-12-23` — Emulador Android (Pixel 3a, API 33), com build debug: listar, criar e abrir item, anexar foto, carrinho do cliente e tela de agendamento funcionaram. Não conferidos: aparelho físico, iOS (o build para iOS 17.4 falhou em `expo-modules-jsi`, erro de concorrência do Swift), agenda, orçamento e promoções no Android.
- `2026-12-23` — No emulador Android: agenda, seleção de itens em promoções e em orçamento e remoção de item (com foto) funcionaram. Publicar promoção e enviar orçamento não foram exercitados ali por falta de créditos nas contas de teste; seguem cobertos pelos testes da API. O aviso do Expo sobre `Response.blob()` vem de `apps/mobile/lib/api/media.ts` (leitura da foto antes do envio); o envio funciona e trocar por `expo-blob` exige novo build nativo, então ficou só registrado. Continuam sem conferência: iOS e aparelho físico.
- `2026-12-23` — O `[Notifications] run failed` visto uma vez no ambiente local coincidiu com a API já no código novo antes de a `0046` ser aplicada; não se repetiu depois.
- `2026-12-24` — Encerrada: critérios cumpridos; iOS e aparelho físico seguem com a `TASK-034` (`GOLIVE-08`).

## Evidências de conclusão

- `make validate` (API 460, web 112, mobile 149, admin 57, site 32, contracts 19, brand 15), `make test-queue` (13) e `db:check` passaram em `2026-12-23`.
- Navegador (375x812): item `book` criado pelo formulário; catálogo, perfil, carrinho, agendamento, agenda e promoções conferidos.
