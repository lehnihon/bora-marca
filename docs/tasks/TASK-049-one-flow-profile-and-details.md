---
task_id: TASK-049
title: One flow for any item, redesigned profile and details
status: done
phase: PHASE-001V
depends_on:
  - TASK-048
requirements:
  - FR-BOOKING-022
  - FR-BOOKING-023
  - FR-ORDER-011
  - FR-REVIEW-009
  - FR-CATALOG-014
implementation_status: done
branch_suggestion: feat/TASK-049-one-flow-profile-and-details
---

# TASK-049 — One flow for any item, redesigned profile and details

## Objetivo

Marcar e pedir do mesmo jeito, com perfil, avaliações e detalhes fáceis de ler.

## Contexto

Pedido do usuário em `2026-12-29`, testando o web, com uma imagem de referência para o perfil.

## Dependências

[TASK-048](TASK-048-simple-hours-and-booking-gaps.md) e [ADR 0027](../adr/0027-one-booking-flow-for-any-item.md).

## Escopo

- Fluxo único com quantidades na API, web e app; migration `0050`.
- Perfil com foto grande, abas, avaliações paginadas com estrelas e carrinho fixo.
- Detalhe de horário e pedido redesenhado.
- Negócios de alimentos e ilustrações originais no seed.
- Linha da etapa atual por baixo do número.

## Fora de escopo

- Entrega como estado do pedido; pagamento pela plataforma; mudança nos limites de marcação.

## Checklist

- [x] STEP-01 — API: linhas do horário, disponibilidade por carrinho, pedido dentro do expediente e avaliações paginadas.
- [x] STEP-02 — Fluxo único no web e no app.
- [x] STEP-03 — Perfil e avaliações.
- [x] STEP-04 — Detalhes de horário e pedido.
- [x] STEP-05 — Seed de alimentos com imagens.

## Critérios de aceite

- [x] AC-01 — Vários itens e unidades são marcados de uma vez, com duração somada.
- [x] AC-02 — Só produtos viram pedido de retirada, dentro do expediente.
- [x] AC-03 — Total com item sem preço fixo nunca aparece como zero.
- [x] AC-04 — Avaliações são lidas no perfil, com estrelas e texto acessível.

## Validação

`make validate`, `make test-queue` e conferência no navegador.

## Progress log

- `2026-12-29` — Plano aprovado e implementado. O link antigo de avaliações e o de pedido redirecionam.

## Evidências de conclusão

- `make validate` (API 489, web 120, app 160, admin 58, site 32, contracts 19, brand 15) e `make test-queue` (13) passaram em `2026-12-29`.
- No navegador, como cliente, em `375px`: pedido de doces (2 itens, R$ 15,00) até o detalhe; horário com 2 visitas e 1 produto (120 minutos, “a combinar”), depois cancelado; perfil e avaliações; detalhe de horário existente. Em `1024px`: perfil de alimentos.
- Não conferido: app no aparelho ou emulador, telas do profissional visualmente e leitor de tela.
