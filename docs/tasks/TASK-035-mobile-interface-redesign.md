---
task_id: TASK-035
title: Mobile interface redesign
status: done
phase: PHASE-014C
depends_on:
  - TASK-004
requirements:
  - NFR-ACCESSIBILITY-001
implementation_status: completed
branch_suggestion: main
---

# TASK-035 — Mobile interface redesign

## Objetivo

Redesenhar a interface de `apps/mobile` sobre a marca vigente, com hierarquia clara, calendário nativo e validação visível, sem mudar funções, contratos ou regras de negócio.

## Contexto

No teste em emulador de 2026-12-18 o app foi considerado feio: telas como pilhas de botões, listas sem estrutura, abas sem ícones, data e hora digitadas. O [DESIGN_SYSTEM](../DESIGN_SYSTEM.md) §6.3 já pedia ícones nas abas e folha nativa para data.

## Dependências

- [TASK-004](TASK-004-client-foundations.md): app Expo, kit Bit Form e tokens de `@bora-marca/brand`.

## Escopo

- Componentes visuais do app e aplicação em todas as telas.
- `DateField`/`TimeField` com seletor nativo; recusa de data passada no cliente.
- Abas Início, Buscar, Agenda, Pedidos e Conta; gestão do negócio fora das abas.

## Não escopo

- Upload de fotos e logo (`TASK-034` `GOLIVE-11`), tema escuro, web, admin, site e API.

## Requisitos e referências

- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md) §5 e §6.3; [BRAND](../BRAND.md); [ADR 0003](../adr/0003-form-validation.md).

## Passos de implementação

1. - [x] `STEP-01` — Dependências (`datetimepicker`, `vector-icons`) e novo APK.
2. - [x] `STEP-02` — Base visual em `components/`.
3. - [x] `STEP-03` — Calendário, erros ao vivo e datas passadas.
4. - [x] `STEP-04` — Abas e navegação.
5. - [x] `STEP-05` — Aplicar o visual em todas as telas.
6. - [x] `STEP-06` — Testes, emulador e documentação.

## Arquivos e módulos esperados

- `apps/mobile/{app,components,lib,screens,test}`.

## Critérios de aceite

- [x] `AC-01` — Nenhuma tela usa data ou hora digitada; datas passadas são recusadas no cliente onde não fazem sentido.
- [x] `AC-02` — Abas com ícone e nome; alvos de 44px; fonte ampliada sem corte.
- [x] `AC-03` — Jornadas de orçamento, agendamento, pedido, gestão e reivindicação refeitas no emulador.
- [x] `AC-04` — `make validate` passa.

## Comandos de validação planejados

- `make validate`.

## Riscos e decisões

- Dependência nativa nova exige APK novo.
- iOS só conta como verificado se o build rodar no simulador.

## Progress log

- `2026-12-18` — Task criada e iniciada a pedido do usuário (app inteiro de uma vez, seletor nativo, abas novas).

- `2026-12-18` — `STEP-01`–`05` feitos. `make validate` passa (mobile 36 suites/135 testes, API 68 arquivos) e `make test-queue` passa (12). No emulador Android (Pixel 3a, API 33) foram conferidos Início, Buscar e resultados, Agendar, calendário nativo (datas passadas desabilitadas) e horários em chips.
- `2026-12-18` — Falta (`STEP-06`, `AC-02`, `AC-03`): Agenda, Pedidos, Conta e gestão no emulador (ele caiu durante a captura, com a máquina sobrecarregada), APK com a cor da marca no calendário (compilado, ainda não instalado), fonte ampliada, largura de tablet, jornadas completas e iOS (não testado). A “ação principal fixa no rodapé” do plano não foi implementada: o botão de envio pertence ao `Form`.
- `2026-12-21` — `STEP-06`, `AC-02` e `AC-03` no emulador Android (Pixel 3a, API 33): abas, gestão do negócio e, com contas fictícias, as jornadas de agendamento, pedido de produto (pedido e confirmação pelo dono), orçamento aberto (pedido, proposta e aceite) e reivindicação com código do `.dev-mailbox`. Fonte conferida em 1,5 e 2,0 e largura de tablet (800dp). O calendário usa a cor da marca. Corrigidos: teclado cobria o campo em foco (o recuo ignorava o cabeçalho); rótulo "Pedidos" cortado na aba com fonte ampliada (cresce até 20%); botão de estado vazio desalinhado; checkbox mostrava "Marcado/Desmarcado" em vez do rótulo; proposta aceita sumia da tela do cliente. `make validate` passa. iOS e leitor de tela não verificados (`TASK-034` `GOLIVE-08`/`AC-05`).

## Evidências de conclusão

`make validate` em 2026-12-21 (mobile 36 suites/135 testes, API 68 arquivos) e as jornadas no emulador registradas no progress log.
