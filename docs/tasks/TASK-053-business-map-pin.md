---
task_id: TASK-053
title: business-map-pin
status: in_progress
phase: PHASE-001Z
depends_on:
  - TASK-052
requirements:
  - FR-LOCATION-002
  - FR-LOCATION-003
  - FR-LOCATION-005
implementation_status: partial
branch_suggestion: feature/TASK-053-business-map-pin
---

# TASK-053 — Business map pin

## Objetivo

Marcar o endereço do negócio com um pin no mapa, sem custo, no app (Android primeiro) e no web.

## Contexto

Pedido do usuário em 2026-12-31: o cadastro do endereço precisa da geolocalização, com um mapa em que a pessoa coloca o pin no ponto exato.

## Dependências

- [TASK-052](TASK-052-professional-screens-reorganization.md): telas do profissional.
- [ADR 0028](../adr/0028-openfreemap-and-business-map-pin.md).

## Escopo

- Contrato e API: `pin` obrigatório; ponto devolvido só a quem administra; centro dos bairros.
- App e web: tela cheia com pin no centro, prévia no formulário e redirecionamento após criar o negócio.

## Não escopo

- Busca de endereço no web, mapa no perfil público e endereço do cliente.

## Passos de implementação

1. - [x] `STEP-01` — Contrato, API e testes.
2. - [x] `STEP-02` — App: mapa, campo do bit-form e testes.
3. - [x] `STEP-03` — Web: mesmas mudanças, conferido no navegador em largura de celular.
4. - [x] `STEP-04` — Build nativo e conferência no Android e no iOS (emulador e simulador).
5. - [ ] `STEP-05` — `make validate` e documentação final.
6. - [x] `STEP-06` — Endereço ↔ ponto pela API (Nominatim), app e web.

## Critérios de aceite

- [x] `AC-01` — Sem ponto, o endereço não é salvo (API, app e web).
- [x] `AC-02` — Só quem administra o negócio recebe as coordenadas.
- [x] `AC-03` — No web, marcar, salvar e reabrir mantém o ponto.
- [x] `AC-04` — No app Android, marcar, salvar e reabrir mantém o ponto.
- [x] `AC-05` — O ponto preenche só campos vazios; rua diferente vira sugestão.

## Progress log

- `2026-12-31` — Contrato, API, app e web implementados. O bit-form devolve uma cópia de cada objeto lido, e um campo com objeto entrava em laço de atualização: o pin vai no formulário como texto.
- `2026-12-31` — Android conferido no emulador (API 33): posição simulada, arrastar, confirmar, salvar e reabrir. Houve um ANR (“app não respondendo”) com o emulador sem memória; não se repetiu após reabrir. Falta conferir em aparelho.
- `2026-12-31` — Busca por endereço testada contra o serviço real: sem o estado, voltavam ruas de outras cidades e estados; com estado, vários candidatos e o filtro de 15 km, 10 de 20 formas de escrever acharam um ponto em Socorro e nenhuma saiu da cidade. Decisão do usuário: o mapa abre pela posição do aparelho primeiro; a rua digitada é a alternativa.
- `2026-12-31` — Proteções contra bloqueio do IP: fila de 1 consulta por segundo com teste do espaçamento, desistência após 4 s, pausa de 10 minutos após 429/403 e 10 consultas por minuto por conta, sempre com resposta vazia.
- `2026-12-31` — iOS conferido no simulador (iPhone 17 Pro): mapa abre na posição simulada, confirmar preenche bairro e rua. Nada foi salvo. O texto do pedido de localização passou a citar o endereço do negócio (vale a partir do próximo build).
