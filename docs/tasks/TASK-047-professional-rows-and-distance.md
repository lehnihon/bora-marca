---
task_id: TASK-047
title: Professional rows, viewer distance and UX adjustments
status: done
phase: PHASE-001T
depends_on:
  - TASK-046
requirements:
  - FR-CATALOG-014
  - FR-SEARCH-003
  - FR-LOCATION-006
implementation_status: done
branch_suggestion: feat/TASK-047-professional-rows-and-distance
---

# TASK-047 — Professional rows, viewer distance and UX adjustments

## Objetivo

Simplificar as listas de profissionais, mostrar a distância a partir da localização consentida e ajustar pontos de uso em `apps/web` e `apps/mobile`.

## Contexto

Pedido do usuário em `2026-12-29`, depois de testar o web. A distância nunca aparecia: só era calculada com um bairro escolhido, e o filtro está desligado desde `2026-12-22`.

## Dependências

[TASK-046](TASK-046-toast-skeleton-double-submit.md).

## Escopo

- Início como destino padrão após o login; “Quem atende” vira “Profissionais”.
- Etapas em bolinhas; rádio no lugar de lista suspensa com até 3 opções.
- Linha de profissional sem botões nem preços, clicável por inteiro, com destaque do plano, cadastro verificado e distância.
- “Usar minha localização” (opcional): guarda só o bairro no aparelho; API aceita `from`, que mede sem filtrar.

## Não escopo

Religar o filtro por bairro; guardar coordenadas; admin e site.

## Passos de implementação

1. - [x] `STEP-01` — API e contratos.
2. - [x] `STEP-02` — Web.
3. - [x] `STEP-03` — Mobile.
4. - [x] `STEP-04` — Testes, conferência visual e documentação.

## Critérios de aceite

- [x] `AC-01` — Após o login, o cliente cai no Início.
- [x] `AC-02` — A linha abre o perfil; o coração não navega.
- [x] `AC-03` — `from` não filtra a busca e nenhuma coordenada é guardada.
- [x] `AC-04` — `make validate` passa.

## Progress log

- `2026-12-29` — Criada a pedido do usuário, com plano aprovado.
- `2026-12-29` — Implementada na API, web e app; item de teste “Teste visita com hora” arquivado no banco local.

## Evidências de conclusão

- `make validate` passou em `2026-12-29` (API, web, admin, site, contratos, marca e 161 testes do app).
- Web conferido no navegador em `375px`, com posição simulada: distância na lista e no perfil, linha abrindo o perfil, coração sem navegar, bolinhas na marcação, rádios na busca e apagar localização.
- Login caindo no Início coberto por testes, sem conferência em tela.
- Não conferidos em tela: app no aparelho/emulador e o destaque do plano (nenhum negócio de teste na lista tem plano vigente).
