---
task_id: TASK-016
title: Stacked logo redesign
status: done
phase: PHASE-001C
depends_on:
  - TASK-015
requirements:
  - DEP-DOCS-001
implementation_status: completed
branch_suggestion: docs/TASK-016-stacked-logo-redesign
---

# TASK-016 — Stacked logo redesign

## Objetivo

Substituir a assinatura visual inicial por uma marca tipográfica mais original e moderna, com `Bora` sobre `Marca!`, iniciais maiúsculas e exclamação como elemento de identidade.

## Contexto

A primeira proposta usava um símbolo B com check e o wordmark `bora marca` em minúsculas. A direção foi rejeitada pelo usuário. A nova exploração deve preservar a paleta e acessibilidade, mas criar uma assinatura tipográfica vertical, confiante e reconhecível, sem símbolo genérico.

## Dependências

- [TASK-015](TASK-015-experience-and-brand-foundation.md): identidade, paleta e regras de design concluídas.

## Escopo

- Criar novos masters SVG verticais e variantes necessárias.
- Renderizar e inspecionar a composição em tamanhos representativos.
- Atualizar `BRAND.md`, índice de assets, README, changelog e demais referências afetadas.
- Validar XML, contraste, links e consistência documental.

## Não escopo

- Alterar arquitetura, produto, requisitos de agenda ou notificações.
- Criar aplicações, componentes ou exports de loja nesta task.
- Usar gradientes, glow, sparkles, pino, foguete ou relógio como solução decorativa.

## Passos de documentação

1. - [x] `LOGO-01` — Definir composição vertical, hierarquia tipográfica e tratamento da exclamação.
2. - [x] `LOGO-02` — Criar masters SVG coloridos e monocromáticos sem dependências externas.
3. - [x] `LOGO-03` — Renderizar, inspecionar e ajustar legibilidade, alinhamento e espaçamento.
4. - [x] `LOGO-04` — Atualizar guias, referências e registros de evolução.
5. - [x] `LOGO-05` — Validar assets, links, status e diff; preencher evidências e concluir.

## Critérios de aceite

- [x] `AC-01` — A assinatura apresenta `Bora` sobre `Marca!`, com B/M maiúsculos e exclamação visível.
- [x] `AC-02` — A composição é distinta da proposta anterior e não depende do antigo símbolo B/check.
- [x] `AC-03` — SVGs são válidos, acessíveis e funcionam nos usos documentados.
- [x] `AC-04` — Guias não contêm instruções contraditórias sobre caixa ou disposição do wordmark.
- [x] `AC-05` — Links, XML, status e `git diff --check` passam sem erros.

## Comandos de validação planejados

- Parsing XML e inspeção de estrutura dos SVGs.
- Renderização local para revisão visual.
- Verificador de links relativos e trailing whitespace.
- `git diff --check` e `git status --short`.

## Progress log

- `2026-12-14` — Task criada em `in_progress` após rejeição da primeira assinatura e solicitação explícita de composição vertical.
- `2026-12-14` — Novo lockup criado com `Bora` sobre `Marca!`, contornos Sora `650`/`800`, exclamação coral inclinada e monograma `B!`; nenhum SVG depende de `<text>` ou fonte externa.
- `2026-12-14` — Composições renderizadas e inspecionadas em tamanho amplo, lockup em `64px` e monograma em `24px`. Guias, README, dependências e changelog foram atualizados.
- `2026-12-14` — XML, ARIA, links, whitespace, status, dependências e diff validados sem erros; task concluída com `implementation_status: completed`.

## Evidências de conclusão

- `docs/brand/logo.svg` apresenta `Bora` sobre `Marca!`, com contornos Sora `650`/`800` e exclamação coral inclinada em `12°`; `logo-monochrome.svg` replica o lockup em `currentColor`.
- `docs/brand/logo-mark.svg` substitui o antigo B/check pelo monograma `B!` coordenado.
- Nenhum master contém `<text>`, scripts, raster ou recursos externos; todos possuem `viewBox`, `<title>`, `<desc>` e referências ARIA consistentes.
- Revisão visual realizada em tamanho amplo, no lockup de `64px` e no monograma de `24px`, com leitura preservada.
- `docs/BRAND.md`, `docs/brand/README.md`, `README.md`, `DESIGN_SYSTEM.md`, roadmap, índice e changelog foram atualizados. `TASK-004` e `TASK-014` consomem os novos masters como dependência.
- Verificação final: 34 arquivos Markdown, 3 SVGs e 16 tasks; zero links quebrados, zero trailing whitespace e zero erros de validação. `git diff --check` passou sem erros e `.logo-tools` foi removido.
