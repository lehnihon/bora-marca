---
task_id: TASK-030
title: Brand identity option 04
status: done
phase: PHASE-001I
depends_on:
  - TASK-015
  - TASK-016
requirements:
  - DEP-DOCS-001
implementation_status: completed
branch_suggestion: docs/TASK-030-brand-identity-option-04
---

# TASK-030 — Brand identity option 04

## Objetivo

Substituir a identidade tipográfica vertical aprovada em `TASK-016` pela Opção 04: símbolo circular azul e verde com check e aperto de mãos, wordmark `Bora Marca?` em uma linha e tagline `AGENDAMENTO DE SERVIÇOS`, com masters SVG, guia de marca e tokens reconciliados.

## Contexto

O usuário selecionou a Opção 04 de uma grade de quatro propostas e confirmou a substituição completa da identidade vigente, incluindo a tagline no logo principal. O repositório não possui rota `/brand`; os assets oficiais vivem em `docs/brand/` e serão consumidos futuramente por `packages/brand`. A mudança substitui a paleta `forest`/`coral`, a assinatura `Bora` sobre `Marca!`, a exclamação inclinada e o monograma `B!`.

## Dependências

- [TASK-015](TASK-015-experience-and-brand-foundation.md): fundação de marca, design system e regras documentais.
- [TASK-016](TASK-016-stacked-logo-redesign.md): decisão histórica substituída por esta task; permanece preservada no histórico.

## Escopo

- Criar `docs/brand/logo.svg` (480×400), `logo-mark.svg` (280×280) e `logo-monochrome.svg` (480×400) a partir da Opção 04.
- Reconstruir o símbolo com geometria vetorial limpa: arcos azul/verde, check verde e aperto de mãos.
- Converter `Bora Marca?` e `AGENDAMENTO DE SERVIÇOS` em contornos Sora, sem `<text>` nem recursos externos.
- Definir `color.brand.blue` `#2B5CE6` e `color.brand.green` `#24B46A`, com tagline em `color.text.secondary` `#58645F`.
- Atualizar `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/README.md`, `README.md` e `CHANGELOG.md`.
- Validar XML, ARIA, contraste, renderização em tamanhos-alvo e referências documentais.

## Não escopo

- Criar rota `/brand`, `apps/*`, `packages/brand` ou qualquer runtime.
- Gerar exports raster, favicon ICO, assets de loja ou pipeline de mídia.
- Alterar requisitos funcionais, schema, arquitetura ou guardrails de produto.
- Preservar a paleta ou a assinatura de `TASK-016` como identidade vigente.

## Requisitos e referências

- [BRAND.md](../BRAND.md): identidade verbal, visual, paleta, tipografia, área de proteção, usos e acessibilidade.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): tokens de cor, componentes e superfícies.
- [brand/README.md](../brand/README.md): índice, incorporação e requisitos de export.
- [TASK-016](TASK-016-stacked-logo-redesign.md): histórico da assinatura substituída.
- [ROADMAP](../ROADMAP.md), fase `PHASE-001I` — registro e critério de saída.

## Passos de implementação

1. - [x] `STEP-01` — Reconstruir o símbolo da Opção 04 como paths e formas vetoriais limpas.
2. - [x] `STEP-02` — Converter wordmark e tagline em contornos Sora e montar os três masters com `viewBox`, `<title>`, `<desc>` e ARIA.
3. - [x] `STEP-03` — Definir tokens azul/verde, recalcular contrastes e atualizar `BRAND.md` e `DESIGN_SYSTEM.md`.
4. - [x] `STEP-04` — Atualizar índice de assets, README e referências de tamanhos, fundos, monocromia e incorporação.
5. - [x] `STEP-05` — Criar esta task, sincronizar índice/roadmap/changelog e atualizar dependências afetadas.
6. - [x] `STEP-06` — Validar XML, ARIA, ausência de recursos proibidos, renderização, links, whitespace e `git diff --check`.

## Arquivos e módulos esperados

- `docs/brand/logo.svg`, `docs/brand/logo-mark.svg`, `docs/brand/logo-monochrome.svg` — masters oficiais da Opção 04.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/README.md` — identidade, tokens e instruções de uso.
- `docs/tasks/TASK-030-brand-identity-option-04.md`, `docs/tasks/README.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md` — rastreabilidade.
- `README.md`, `docs/tasks/TASK-004-client-foundations.md`, `docs/tasks/TASK-014-production-readiness.md` — referências e dependências de consumo.

## Critérios de aceite

- [x] `AC-01` — Os três SVGs reproduzem a Opção 04 com símbolo, `Bora Marca?` e tagline, sem `<text>`, scripts, raster ou fontes externas.
- [x] `AC-02` — `logo-monochrome.svg` usa somente `currentColor`, preservando a leitura do símbolo, do wordmark e da tagline.
- [x] `AC-03` — Guias e design system usam os novos tokens, contrastes verificados e regras de uso sem referências atuais a `forest`/`coral`, exclamação ou monograma `B!`.
- [x] `AC-04` — Tasks, índice, roadmap, README e changelog permanecem consistentes, sem declarar runtime implementado.
- [x] `AC-05` — Validações de XML, renderização, links, whitespace e diff registradas no progress log e nas evidências.

## Comandos de validação planejados

- Parser XML e inspeção estrutural dos SVGs.
- Renderização local dos masters em tamanho amplo, `160px`, `64px`, `24px` e `16px`.
- Verificação de links relativos e trailing whitespace.
- `git diff --check` e `git status --short`.

## Riscos e decisões

- **Fidelidade à referência raster:** a Opção 04 foi fornecida como imagem; o símbolo foi reconstruído com geometria limpa e revisão visual, sem auto-trace de baixa qualidade.
- **Contraste do verde:** `#24B46A` tem contraste aproximado de `2.53:1` sobre `warm background`; fica restrito a acento, símbolo e superfície com texto `ink`, nunca texto pequeno ou limite essencial isolado.
- **Tamanho mínimo:** a tagline exige largura mínima de `160px` no lockup completo; abaixo disso, usar `logo-mark.svg`.
- **Histórico:** `TASK-016` permanece `done` como registro da decisão anterior; `TASK-030` documenta a substituição vigente.

## Progress log

- `2026-12-14` — Task criada em `in_progress` após escolha e confirmação explícita da Opção 04 com tagline.
- `2026-12-14` — Símbolo, wordmark e tagline vetorizados; três masters gerados com dimensões `480×400`, `280×280` e `480×400`.
- `2026-12-14` — Paleta `blue`/`green` definida, contrastes recalculados e documentos de marca/design atualizados; referências de consumo em `TASK-004` e `TASK-014` reconciliadas.
- `2026-12-14` — Validação final passou: 3 SVGs válidos, 56 arquivos Markdown, 846 links relativos sem destinos ausentes, zero trailing whitespace, renderização revisada e `git diff --check` sem erros; task concluída com `implementation_status: completed`.

## Evidências de conclusão

- `docs/brand/logo.svg`, `docs/brand/logo-mark.svg` e `docs/brand/logo-monochrome.svg` são SVGs válidos com `viewBox`, `<title>`, `<desc>`, ARIA e apenas paths/formas; nenhum contém `<text>`, script, imagem raster ou recurso externo.
- O lockup colorido tem 480×400 e combina `#2B5CE6`, `#24B46A` e `#58645F`; o símbolo isolado tem 280×280; o monochrome usa somente `currentColor`.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/README.md`, `README.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, índice e tasks dependentes foram reconciliados; nenhum runtime foi implementado.
- Renderização revisada em tamanho amplo, `160px`, `64px`, `24px` e `16px`; contrastes `blue`/`warm background` `5.24:1`, `ink`/`green` `6.20:1` e `green`/`warm background` `2.53:1` registrados nos guias.
- Validação final: `xmllint` e parser XML aprovaram os três SVGs; checagem de Markdown encontrou 56 arquivos, 846 links relativos, zero links quebrados e zero trailing whitespace; `git diff --check` passou.
