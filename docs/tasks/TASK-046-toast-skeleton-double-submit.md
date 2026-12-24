---
task_id: TASK-046
title: Toast, loading skeletons and double submit protection
status: done
phase: PHASE-001S
depends_on:
  - TASK-004
requirements:
  - FR-CLIENT-001
  - FR-CLIENT-002
implementation_status: done
branch_suggestion: feat/TASK-046-toast-skeleton-double-submit
---

# TASK-046 — Toast, loading skeletons and double submit protection

## Objetivo

Padronizar o retorno de sucesso e erro, o carregamento e a proteção contra clique duplo em `apps/web`, `apps/mobile` e `apps/admin`.

## Contexto

Pedido do usuário em `2026-12-24`. Cada tela montava o próprio aviso de sucesso e só os botões de formulário travavam durante o envio.

## Dependências

[TASK-004](TASK-004-client-foundations.md).

## Escopo

- Toast próprio em cada superfície (sem pacote UI compartilhado nem dependência nova): sucesso some sozinho; erro fica até fechar.
- Kit de formulários: `successMessage`, toast de erro do servidor (o resumo no formulário continua) e trava contra envio repetido.
- Botões de ação travam enquanto a ação roda; o cliente HTTP junta mutações idênticas em andamento.
- Skeleton de carregamento com formato de conteúdo, sem animação com redução de movimento.

## Não escopo

`apps/site` (sem formulários nem carregamento de dados) e a API.

## Passos de implementação

1. - [x] `STEP-01` — Web.
2. - [x] `STEP-02` — Mobile.
3. - [x] `STEP-03` — Admin.
4. - [x] `STEP-04` — Testes, conferência visual e documentação.

## Critérios de aceite

- [x] `AC-01` — Cadastros e salvamentos mostram toast de sucesso; falha do servidor mostra toast de erro.
- [x] `AC-02` — Um segundo toque não repete a mutação.
- [x] `AC-03` — Telas em carregamento mostram skeleton.
- [x] `AC-04` — `make validate` passa.

## Progress log

- `2026-12-24` — Criada a pedido do usuário.
- `2026-12-24` — Implementada em web, app e admin.
- `2026-12-24` — Ajustes pedidos: explicação da tela em modal; skeleton por tela (app) e por rota (web); toasts em remoções, cancelamentos e mudanças de situação; correção da tela aberta duas vezes no toque duplo (`apps/mobile/lib/router.ts`).

## Evidências de conclusão

- `make validate` passou em `2026-12-24`; testes em `apps/web/test/feedback.test.tsx` e `apps/mobile/test/feedback.test.tsx`.
- Toast conferido na web (375px) e no emulador Android ao salvar as ferramentas do negócio.
- Ajustes conferidos no Android: modal, toque duplo em “Logo e fotos” (um só “Voltar” retorna ao Negócio), skeleton de fotos e toast; na web (375px): modal e skeleton da rota de Equipe.
- Não conferidos em tela: os demais skeletons, toast de erro, admin, iOS e aparelho físico.
