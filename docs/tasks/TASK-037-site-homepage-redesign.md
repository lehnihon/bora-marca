---
task_id: TASK-037
title: Site homepage redesign
status: done
phase: PHASE-001K
depends_on:
  - TASK-004
  - TASK-036
requirements:
  - FR-SITE-002
  - FR-SITE-004
  - FR-SITE-005
implementation_status: completed
branch_suggestion: feat/TASK-037-site-homepage-redesign
---

# TASK-037 — Site homepage redesign

## Objetivo

Redesenhar a homepage de `apps/site` e corrigir o conteúdo que apresentava funções diferentes como se fossem passos.

## Contexto

Em `2026-12-22` o usuário apontou que “Como funciona” numerado `01`–`03` parecia uma sequência, embora agendar, pedir orçamento e encomendar sejam independentes. Pediu cerca de 20 ideias de site para escolher e imagens para o site, sem poluir o repositório.

## Dependências

- [TASK-004](TASK-004-client-foundations.md): site institucional.
- [TASK-036](TASK-036-brand-identity-chosen-day.md): identidade visual.

## Escopo

- Unir “o que dá para encontrar” e “como funciona” numa seção de três funções sem numeração.
- Estudos de layout fora do repositório e aplicação da opção escolhida.
- Imagens de licença livre, identificadas como ilustrativas.

- Busca do site fixa em Socorro e filtro por bairro oculto em web e mobile (pedido do usuário em `2026-12-22`).

## Não escopo

- Regras da API de busca, endereço/bairro de pedidos e cadastro, e publicação.

## Critérios de aceite

- [x] `AC-01` — As três funções aparecem como independentes, sem numeração.
- [x] `AC-02` — Opção escolhida pelo usuário aplicada, com revisão visual em celular e desktop.
- [x] `AC-03` — Imagens usadas têm fonte e licença registradas e texto alternativo.
- [x] `AC-04` — Lint, typecheck, testes e build passam.

## Progress log

- `2026-12-22` — Task criada; conteúdo das três funções reescrito; 20 estudos preparados fora do repositório. Lint, typecheck, build e 32 testes do site passaram; `/` revisada em desktop. Falta a escolha do layout; ao aplicá-lo, atualizar `docs/DESIGN_SYSTEM.md` (seção da homepage).

- `2026-12-22` — Usuário escolheu a ideia 03; aplicada com header transparente na rolagem (CSS), busca fixa em Socorro e fotos em `apps/site/assets/photos`. Filtro por bairro oculto em web e mobile. Lint, typecheck e testes de site (32), web (112) e mobile (149) passaram; site revisado em 1280px e 390px no Chrome. Web e mobile não foram revisados visualmente.

- `2026-12-22` — Sublinhados trocados por efeitos de hover; usuário aprovou (“Ficaram bons”). `make validate` passou com exit 0.

## Evidências de conclusão

Aceite visual do usuário e `make validate` em `2026-12-22`. A autorização de imagem das fotos, necessária antes de publicar, está em `TASK-034` (`GOLIVE-19`).
