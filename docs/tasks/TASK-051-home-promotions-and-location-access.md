---
task_id: TASK-051
title: Customer home promotions, level icons and location access
status: done
phase: PHASE-001X
depends_on:
  - TASK-050
requirements:
  - FR-PROMOTION-002
  - FR-PROMOTION-004
  - FR-LOCATION-006
  - FR-GAMIFICATION-009
implementation_status: completed
branch_suggestion: feat/TASK-051-home-promotions
---

# TASK-051 — Customer home promotions, level icons and location access

## Objetivo

Deixar a home do cliente mais limpa, com as promoções em destaque, um ícone por nível igual nas duas superfícies, vantagens por tipo de conta em `/points` e a localização pedida no acesso.

## Contexto

Pedido do usuário depois de testar a [TASK-050](TASK-050-level-medals-and-plan-screen.md). Plano e desenho (opção com miniaturas) aprovados antes da implementação.

## Dependências

- [TASK-050](TASK-050-level-medals-and-plan-screen.md): medalhas e planos por tipo de conta.

## Escopo

- `imageUrl` na promoção pública (item, capa ou logo) e promoções de exemplo no seed.
- Home: banner e miniaturas; sem alertas, seletor de cidade, filtro de bairro e botão de localização.
- Pedido de localização no acesso, lembrete ocasional e controle na Conta.
- Ícones por nível em `packages/brand`; `/points` conforme a conta.

## Não escopo

- Upload de imagem própria da promoção, patrocínio, boost ou notificação de promoções.

## Passos de implementação

1. - [x] `STEP-01` — Ícones por nível na web e no app.
2. - [x] `STEP-02` — `/points` por tipo de conta.
3. - [x] `STEP-03` — Imagem da promoção e seed.
4. - [x] `STEP-04` — Home e localização na web e no app.
5. - [x] `STEP-05` — Testes, documentação e conferência visual.

## Critérios de aceite

- [x] `AC-01` — A home mostra a primeira promoção em banner e as demais em miniaturas; sem promoção, nada.
- [x] `AC-02` — A localização é pedida no acesso; só o bairro é guardado; quem apaga não é perguntado de novo.
- [x] `AC-03` — Cada nível tem o mesmo ícone na web e no app.
- [x] `AC-04` — Cliente e profissional veem as próprias vantagens.

## Riscos e decisões

- O banner abre o detalhe da promoção, público; perfil e contato continuam exigindo login.
- Com o bairro informado, a área atendida filtra as promoções, sem controle visível na home.

## Progress log

- `2026-12-29` — Implementada e validada localmente.

## Evidências de conclusão

- `make validate` (brand 15, contracts 19, admin 58, web 124, site 32, mobile 160, API 491) e `make test-queue` (13).
- Web a 375px: home, busca, `/points` e Conta. Emulador Android: pedido de permissão, aviso após negar, home, `/points` e Conta.
- Não conferido visualmente: `/points` de profissional (coberto por teste) e o aviso de localização no navegador (coberto por teste).
