---
task_id: TASK-059
title: buttons-links-and-motion
status: done
phase: PHASE-001Z
depends_on:
  - TASK-058
requirements:
  - FR-CATALOG-014
implementation_status: completed
branch_suggestion: feature/TASK-059-buttons-links-and-motion
---

# TASK-059 — Buttons, links and motion

## Objetivo

Padronizar botões e links, com animação e padrão destrutivo.

## Contexto

Pedido do usuário em 2026-12-31.

## Dependências

- [TASK-058](TASK-058-sign-in-redesign-and-google.md): trabalho anterior da mesma rodada.

## Critérios de aceite

- [x] `AC-01` — Página com a lista e 10 opções de animação de botão e de link (`docs/design/motion-options.html`).
- [x] `AC-02` — Opções escolhidas aplicadas em um ponto único por plataforma, respeitando “reduzir movimento”.
- [x] `AC-03` — Cancelar, remover, encerrar, apagar e sair no padrão vermelho.

## Progress log

- `2026-12-31` — Aguarda a escolha do usuário.
- `2026-12-31` — Escolha: B7 (contorno) nos botões e L10 (afundar) nas linhas. App: `PressRing` no botão e no envio de formulário, `useSink` nas linhas. Web: uma regra em `styles/globals.css` e a classe `press-row`. Padrão vermelho aplicado. Testes de app e web passam; aparência conferida no web e no simulador iOS. A animação em movimento não foi conferida na tela nem em Android.
- `2026-12-31` — Commit a pedido do usuário sem `make validate` nem `make test-queue`, que ficam pendentes.
