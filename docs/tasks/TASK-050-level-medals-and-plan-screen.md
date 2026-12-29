---
task_id: TASK-050
title: Level medals, listing highlights and plan screen per account type
status: done
phase: PHASE-001W
depends_on:
  - TASK-049
requirements:
  - FR-GAMIFICATION-004
  - FR-GAMIFICATION-005
  - FR-GAMIFICATION-009
implementation_status: done
branch_suggestion: feat/TASK-050-level-medals-and-plan-screen
---

# TASK-050 — Level medals, listing highlights and plan screen per account type

## Objetivo

Deixar o nível visível (medalha, nome e barra) e a tela de planos clara sobre o que está ativo.

## Contexto

Pedido do usuário em `2026-12-29`: cinco medalhas, medalha na listagem a partir de Ouro, no perfil público só Diamante, e planos só do tipo da conta.

## Dependências

[TASK-049](TASK-049-one-flow-profile-and-details.md) e [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md).

## Escopo

- 5º nível e nomes (migration `0051`); `medal`, `diamond` e posição do nível nos contratos e na API.
- Medalha, barra e destaques na listagem (web e app).
- Planos só do tipo da conta, com a situação em texto.
- Profissionais fictícios de cada nível no seed.

## Fora de escopo

- Mudança na ordem da busca, nos preços ou na cobrança; novos benefícios para o cliente.

## Checklist

- [x] STEP-01 — Níveis, contratos e API.
- [x] STEP-02 — Medalhas e destaques no web e no app.
- [x] STEP-03 — Tela de planos.
- [x] STEP-04 — Exemplos no seed.
- [x] STEP-05 — Documentação e conferência.

## Critérios de aceite

- [x] AC-01 — A conta mostra nível, posição, barra e o que falta, sem depender só de cor.
- [x] AC-02 — Listagem: medalha a partir de Ouro; plano e Diamante se somam sem mudar a ordem.
- [x] AC-03 — O perfil público só mostra medalha para Diamante.
- [x] AC-04 — Cada conta vê só o próprio plano, com Ativo, Não renova, Pagamento recusado ou Plano gratuito.

## Validação

`make validate`, `make test-queue`, navegador em `375px` e emulador.

## Progress log

- `2026-12-29` — Plano aprovado e implementado. Também corrigido no app o coração vazio quando os favoritos chegavam depois da lista.

## Evidências de conclusão

- `make validate` e `make test-queue` (13) passaram em `2026-12-29`; depois, `test/points.test.ts` (7) com o caso de Ouro/Diamante.
- No navegador (`375px`) e no emulador, como cliente: conta, pontos, listagem com os destaques e, no web, planos e perfil Diamante.
- Não conferido visualmente: telas do profissional (plano “Ativo” visto pela API); recusado e “não renova” só por teste.
