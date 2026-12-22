---
task_id: TASK-036
title: Brand identity chosen day
status: done
phase: PHASE-001J
depends_on:
  - TASK-004
  - TASK-030
requirements:
  - DEP-DOCS-001
implementation_status: completed
branch_suggestion: feat/TASK-036-brand-identity-chosen-day
---

# TASK-036 — Brand identity chosen day

## Objetivo

Substituir a identidade da `TASK-030` pela opção “Dia escolhido”, escolhida pelo usuário em `2026-12-22`, com o subtítulo `Agendamento de serviços`, e aplicá-la aos masters, tokens, site, web, admin e app.

## Contexto

O usuário avaliou duas rodadas de estudos (fora do repositório) e escolheu a proposta 06 da segunda: um calendário reduzido a nove pontos, com o dia marcado em destaque, wordmark `Bora Marca?` em Manrope ExtraBold e interrogação em âmbar.

## Dependências

- [TASK-004](TASK-004-client-foundations.md): superfícies e `packages/brand`.
- [TASK-030](TASK-030-brand-identity-option-04.md): identidade substituída, preservada como histórico.

## Escopo

- Masters `logo.svg`, `logo-vertical.svg` (novo), `logo-mark.svg` e `logo-monochrome.svg`.
- Tokens: azul-marinho e âmbar no lugar de azul e verde, neutros ajustados e nomes `brand.primary`/`brand.accent`.
- Favicons de site, web e admin, imagem Open Graph, ícones do app Expo e cores nativas.
- Guias de marca, design system, índice de assets, roadmap, índice de tasks e changelog.

## Não escopo

- Trocar a família dos títulos (Sora) ou a do corpo (Manrope).
- Redesenhar telas, textos de produto ou regras de negócio.
- Splash screen, assets de loja e publicação.

## Critérios de aceite

- [x] `AC-01` — Masters vetoriais, sem `<text>`, script, raster ou recurso externo, idênticos em `docs/brand` e `packages/brand`.
- [x] `AC-02` — Tokens atendem os contrastes WCAG 2.2 AA testados em `packages/brand`.
- [x] `AC-03` — Nenhuma superfície referencia a paleta ou o símbolo anteriores.
- [x] `AC-04` — Lint, typecheck, testes e build passam.
- [x] `AC-05` — Revisão visual das superfícies web e dos ícones registrada.

## Riscos e decisões

- O âmbar não tem contraste para texto pequeno sobre fundo claro: fica no símbolo, na interrogação e em superfícies com texto escuro.
- O ícone do app em aparelho só muda após novo `expo prebuild`/build nativo; a conferência em aparelho segue na `TASK-034`.

## Progress log

- `2026-12-22` — Task criada em `in_progress` após a escolha do usuário.
- `2026-12-22` — Masters, tokens, favicons, Open Graph e ícones do app aplicados; validações e revisão visual concluídas.

## Evidências de conclusão

- `packages/brand`: testes de contraste, masters byte a byte e SVGs autocontidos aprovados.
- `lint`, `typecheck`, `build`, `test:scripts`, `check:boundaries`, `check:secrets` e `git diff --check` aprovados; testes de todos os pacotes exceto a API aprovados (mobile: 149).
- Os testes de `apps/api` não foram executados (exigem PostgreSQL); a task não altera a API.
- Revisão visual no Chrome headless: home do site (1280 e 500 px), Open Graph, home do web, entrada do admin e os três ícones do app. Sem conferência em aparelho nem em build nativo.
