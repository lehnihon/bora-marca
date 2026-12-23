---
task_id: TASK-038
title: Mobile-first app layout
status: in_progress
phase: PHASE-001L
depends_on:
  - TASK-004
  - TASK-037
requirements:
  - FR-CLIENT-001
  - FR-CLIENT-002
  - FR-BOOKING-018
  - FR-CATALOG-012
  - FR-CATALOG-013
  - FR-CATALOG-014
  - FR-ACCOUNT-005
  - FR-ACCOUNT-006
  - FR-CATALOG-015
implementation_status: in_progress
branch_suggestion: feat/TASK-038-mobile-first-app-layout
---

# TASK-038 — Mobile-first app layout

## Objetivo

Dar ao app web e ao app mobile um mesmo layout, pensado primeiro para o celular, com abas embaixo, e uma busca mais organizada.

## Contexto

Pedido do usuário em `2026-12-22`: cerca de 20 layouts para escolher; o escolhido vale para o mobile e para o app web, que continua responsivo e bom no desktop.

## Dependências

- [TASK-004](TASK-004-client-foundations.md): fundações web e mobile.
- [TASK-037](TASK-037-site-homepage-redesign.md): visual do site e filtro por bairro oculto.

## Escopo

- Campo de busca que aceita texto livre ou a escolha de um serviço, e botão “Filtros avançados”, em web e mobile.
- Estudos de layout fora do repositório.
- Aplicar o layout escolhido: abas Início, Propostas, Marcar, Agenda e Conta no celular e menu no topo no desktop.
- Marcar por horário (consulta nova entre negócios) ou por profissional; busca por nome no Início.
- Cartão com as ferramentas de cada negócio; “Consultar preço” pelo WhatsApp; pedido direto sai das telas.
- Favoritos e foto de perfil opcional ([ADR 0023](../adr/0023-optional-customer-photo.md)).
- Modo profissional no web e no app, com tela Hoje e chaves de marcar, catálogo e WhatsApp (prévia aprovada em `2026-12-22`).

## Não escopo

- Ranking da busca, site institucional e admin.

## Critérios de aceite

- [x] `AC-01` — Busca com campo de texto com sugestões e filtros avançados recolhidos, em web e mobile.
- [x] `AC-02` — Layout escolhido aplicado no mobile e no app web.
- [x] `AC-03` — App web revisado em celular, tablet e desktop.
- [x] `AC-04` — Lint, typecheck, testes e build passam após o layout.
- [x] `AC-05` — Disponibilidade por dia, busca por nome e agenda ativa no resumo, com testes de autorização.
- [x] `AC-06` — Favoritos privados com testes de autorização e idempotência.
- [x] `AC-07` — Foto do usuário privada, visível ao negócio só após a contratação, com testes negativos.
- [x] `AC-08` — Chaves de marcar, catálogo e WhatsApp aplicadas no servidor, com testes de autorização e de recusa.
- [x] `AC-09` — Modo profissional com as cinco abas e a tela Hoje, em web e mobile.

## Progress log

- `2026-12-22` — Busca reorganizada; lint, typecheck e testes de web (112) e mobile (149) passaram; web conferido no navegador, mobile não. 20 estudos preparados fora do repositório.

- `2026-12-22` — Ideia final aprovada pelo usuário numa prévia fora do repositório; PRD, ADR 0023 e schema atualizados.
- `2026-12-22` — Layout aplicado em web e mobile. “Por horário” deixa de oferecer negócios que a própria pessoa administra (a confirmação já os recusava); busca, cartões e perfil ainda mostram “Marcar” nesse caso.
- `2026-12-22` — Topo do app mobile igual ao do web (símbolo da marca, sem título na barra), conferido em emulador Android. Prévia da visão do profissional montada fora do repositório.
- `2026-12-22` — Modo profissional (abas Hoje, Propostas, Agenda, Catálogo e Negócio) em web e mobile, com as chaves de marcar, catálogo e WhatsApp (migration `0045`). Negócio abre pela Conta.
- `2026-12-22` — Revisão contra a prévia a pedido do usuário: removida a barra com o símbolo (no celular só as abas; telas internas com “Voltar”; o menu no topo fica do tablet para cima). Início e Conta com o azul até o topo, saldo de propostas em cartão azul, categorias em blocos, agenda em linhas com o dia, busca com filtro em ícone. Substitui o topo registrado na entrada anterior.
- `2026-12-22` — Diferenças que ficaram em relação à prévia: categorias sem foto (não há imagem no cadastro), cartões de busca e perfil mantêm preço por item e os demais botões existentes.
- `2026-12-23` — Hoje do profissional com o mesmo topo de marca do Início do cliente (bloco azul, logo e sino).

- `2026-12-23` — Título com sino nas abas, explicações atrás do ícone de informação e escala de fonte compacta no celular (app e web).

## Evidências de conclusão

- `make validate` com saída 0 após a revisão: API 468, web 114, mobile 149, admin 57, site 32, brand 15 e contracts 19 testes; build, migrations, fronteiras e segredos. Uma primeira rodada falhou em um teste de concorrência de encomendas (`orders.test.ts`, área não alterada), que passou nas três execuções isoladas e na rodada seguinte.
- Testes de autorização, idempotência e privacidade em `apps/api/test/client-app.test.ts`.
- Web no navegador em 360, 390, 768 e 1280 px (nem todas as telas em todas as larguras); zoom/reflow e leitor de tela não revisados.
- App em emulador Android: abas do cliente e do profissional, Marcar por horário até a confirmação, busca por profissional, favoritar e envio da foto.
- Não verificado: iOS (não compila com o Xcode instalado, ver `TASK-004`) e aparelho real.
- Falta o aceite do usuário nas telas reais.
