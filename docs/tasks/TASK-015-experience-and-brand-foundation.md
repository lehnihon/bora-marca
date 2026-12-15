---
task_id: TASK-015
title: Experience and brand foundation
status: done
phase: PHASE-001B
depends_on:
  - TASK-001
requirements:
  - DEP-DOCS-001
  - FR-CLIENT-001
  - FR-SITE-001
  - FR-BOOKING-009
  - FR-NOTIFICATION-009
implementation_status: completed
branch_suggestion: docs/TASK-015-experience-and-brand-foundation
---

# TASK-015 — Experience and brand foundation

## Objetivo

Ampliar a fundação documental com site institucional separado, identidade visual, regras de design por plataforma, agenda profissional utilizável, política completa de lembretes e paridade essencial entre web e mobile.

## Contexto

A fundação original definiu `apps/web`, `apps/admin` e `apps/mobile`, mas não incluía site institucional, identidade visual ou regras detalhadas de experiência. A agenda possuía modelo de dados robusto, porém faltavam comportamentos de calendário e ciclo de vida dos lembretes. Esta task registra e reconcilia a ampliação sem implementar as aplicações.

## Dependências

- [TASK-001](TASK-001-documentation-foundation.md): fundação documental concluída.
- [TASK-002](TASK-002-monorepo-foundation.md): permanece `ready`; esta ampliação não inicia sua implementação.

## Escopo

- Criar ADR para `apps/site`, separação das superfícies e paridade essencial web/mobile.
- Criar identidade visual, logo SVG e regras de uso da marca.
- Criar design system documental para site, web, admin e mobile.
- Detalhar agenda profissional e lembretes para cliente e profissional.
- Atualizar arquitetura, schema, tasks, roadmap, README, AGENTS e changelog.

## Não escopo

- Implementar Next.js, Expo, componentes, telas ou animações em código.
- Integrar Google/Apple Calendar ou Web Push no `MVP`.
- Escolher hospedagem, domínios ou fornecedores de fotografia.
- Criar publicidade, depoimentos fictícios, métricas fictícias ou conteúdo enganoso.
- Alterar o estado `ready` de `TASK-002` ou iniciar tasks de implementação.

## Requisitos e referências

- [PRD.md](../../PRD.md): produto, agenda, notificações e critérios de aceite.
- [ARCHITECTURE.md](../../ARCHITECTURE.md): clientes, estrutura e ambientes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md): disponibilidade e notificações.
- [ADR 0001](../adr/0001-monorepo-structure.md): separação original dos clientes.
- [ROADMAP](../ROADMAP.md): sequência e status.
- [CHANGELOG](../CHANGELOG.md): registro da ampliação.

## Passos de documentação

1. - [x] `EXPERIENCE-01` — Registrar a decisão de `apps/site`, paridade essencial web/mobile e limites das superfícies em ADR.
2. - [x] `EXPERIENCE-02` — Criar guia da marca e assets SVG simples, acessíveis e reutilizáveis.
3. - [x] `EXPERIENCE-03` — Criar regras de design e anti-padrões para layouts modernos por plataforma.
4. - [x] `EXPERIENCE-04` — Atualizar PRD com site, paridade essencial, agenda profissional e lembretes.
5. - [x] `EXPERIENCE-05` — Reconciliar arquitetura e schema com site, brand package e ciclo de vida dos lembretes.
6. - [x] `EXPERIENCE-06` — Atualizar tasks futuras, roadmap, README, AGENTS e changelog.
7. - [x] `EXPERIENCE-07` — Validar links, SVGs, consistência, status e escopo documental; preencher evidências e concluir a task.

## Arquivos e módulos esperados

- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md` e `docs/brand/*.svg`.
- `docs/adr/0005-client-surfaces-and-experience.md`.
- Documentos centrais, tasks futuras e guias de trabalho existentes.

## Critérios de aceite

- [x] `AC-01` — `apps/site` é documentado como app Next.js independente, sem misturar site, web app e admin.
- [x] `AC-02` — Logo possui variantes SVG válidas e regras de contraste, safe area e tamanho mínimo.
- [x] `AC-03` — Design system diferencia site, web, mobile e admin e proíbe padrões visuais genéricos.
- [x] `AC-04` — Agenda cobre visões, filtros, bloqueios, ações, permissões, timezone e acessibilidade.
- [x] `AC-05` — Lembretes cobrem antecedências, destinatários, preferências, reagendamento, cancelamento, deduplicação e timezone.
- [x] `AC-06` — Web/mobile possuem matriz de paridade e exceções explícitas.
- [x] `AC-07` — Links, status, dependências e documentos permanecem consistentes, sem declarar runtime implementado.

## Comandos de validação planejados

- Verificador de links relativos e trailing whitespace.
- Parser XML para validar todos os SVGs.
- Revisão cruzada de requisitos, tasks, ADRs, índice e roadmap.
- `git diff --check` e `git status --short`.

## Riscos e decisões

- **Escopo visual genérico:** regras proibitivas e exemplos específicos são obrigatórios para evitar aparência artificial.
- **Site acoplado ao admin:** aplicação separada preserva segurança, cache e deployment.
- **Lembretes atrasados:** workers revalidam estado/horário e descartam envios obsoletos.
- **Paridade literal:** web e mobile compartilham jornadas, não componentes ou layouts pixel a pixel.

## Progress log

- `2026-12-11` — Task criada em `in_progress` para registrar a ampliação solicitada, sem implementação de runtime.
- `2026-12-11` — ADR 0005, guia de marca, design system e três masters SVG foram criados. O símbolo foi renderizado e inspecionado visualmente; todos os SVGs passaram por parsing XML.
- `2026-12-11` — PRD e schema receberam site, paridade web/mobile, agenda profissional e o ciclo de vida completo dos lembretes, sem criar tabelas redundantes de calendário/lembretes.
- `2026-12-11` — Arquitetura, Make/production-like, tasks futuras, README, AGENTS, roadmap e changelog foram reconciliados com `apps/site` e `packages/brand`.
- `2026-12-11` — Validação encontrou 33 arquivos Markdown e 3 SVGs, sem links relativos quebrados ou trailing whitespace. Tasks 004, 007, 008 e 014 mantêm 10 passos desmarcados. Contrastes da paleta foram calculados e conferem com o guia.
- `2026-12-11` — Task concluída com evidências documentais; `TASK-002` permanece `ready` e nenhuma aplicação foi implementada.

## Evidências de conclusão

- `docs/adr/0005-client-surfaces-and-experience.md` registra a separação de `apps/site`, paridade web/mobile e `packages/brand`.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md` e `docs/brand/README.md` definem identidade, componentes, layouts, conteúdo, anti-padrões e QA acessível.
- `docs/brand/logo.svg`, `logo-mark.svg` e `logo-monochrome.svg` são SVGs válidos, editáveis, com `viewBox`, `<title>` e `<desc>`, sem scripts ou recursos raster externos.
- `PRD.md` contém `FR-CLIENT-001`–`002`, `FR-SITE-001`–`006`, `FR-BOOKING-009`–`013`, `FR-NOTIFICATION-009`–`015` e `AC-MVP-024`–`027`.
- `DATABASE_SCHEMA.md` reutiliza agenda/notificações existentes e adiciona somente preferências/campos necessários a offsets e quiet hours.
- Links relativos, whitespace, quantidade de passos, status/dependências, parsing XML e contrastes foram verificados com sucesso; `git diff --check` não apresentou erros.
