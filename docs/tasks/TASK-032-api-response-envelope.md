---
task_id: TASK-032
title: API response envelope
status: done
phase: PHASE-003C
depends_on:
  - TASK-031
requirements:
  - NFR-SECURITY-001
implementation_status: completed
branch_suggestion: refactor/TASK-032-api-response-envelope
---

# TASK-032 — API response envelope

## Objetivo

Padronizar todas as respostas de sucesso de `/api/v1` no envelope `{ data, meta }`, com paginação por cursor em `meta.page`, mantendo o envelope de erro `{ error }` já existente, antes que os clientes da `TASK-004` consumam a API.

## Contexto

Após a `TASK-031`, erros já seguiam `{ error: { code, message, requestId, fieldErrors? } }`, mas o sucesso devolvia o DTO sem envelope e listas devolviam `{ items, nextCursor }`. Cada cliente teria de tratar formatos diferentes por rota.

## Dependências

- [TASK-031](TASK-031-api-layering-and-domain-errors.md): camadas e erros de domínio da API.

## Escopo

- Schemas `dataEnvelopeSchema`/`pageEnvelopeSchema` e metadados em `packages/contracts`, substituindo `cursorPageSchema`/`CursorPage`.
- `PageResult` e `toPage()` na API; interceptor global que envelopa toda resposta de sucesso de `/api/v1`.
- Swagger documentando o envelope (`ApiJsonResponse`, `ApiPageResponse`).
- Testes de contrato, interceptor e integração; ADR 0015 e documentação.

## Não escopo

- Alterar o envelope de erro.
- Envelopar `/api/auth/*` (contrato do Better Auth).
- Paginação com `total` ou número de página.

## Requisitos e referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 9.3 e 11.3.
- [ADR 0015](../adr/0015-api-response-envelope.md) e [ADR 0014](../adr/0014-api-layering-and-domain-errors.md).

## Passos de implementação

1. - [x] `STEP-01` — Schemas e tipos de envelope em `packages/contracts`, com testes.
2. - [x] `STEP-02` — `PageResult`/`toPage()` e interceptor global na API.
3. - [x] `STEP-03` — Swagger e listagem de `admin/role-assignments` no novo formato.
4. - [x] `STEP-04` — Testes unitários do interceptor e ajuste dos testes de integração.
5. - [x] `STEP-05` — ADR 0015, arquitetura, AGENTS, `TASK-004`, CHANGELOG e evidências.

## Arquivos e módulos esperados

- `packages/contracts/src/envelope.ts`, `pagination.ts`.
- `apps/api/src/common/page.ts`, `response-envelope.interceptor.ts`, `openapi.ts`.
- `docs/adr/0015-api-response-envelope.md`.

## Critérios de aceite

- [x] `AC-01` — Toda resposta de sucesso de `/api/v1` tem `data` e `meta.requestId` igual ao header `x-request-id`.
- [x] `AC-02` — Listas paginadas expõem `data[]` e `meta.page` (`limit`, `nextCursor`, `hasMore`) sem repetir nem pular itens.
- [x] `AC-03` — Erros e `/api/auth/*` mantêm o formato atual.
- [x] `AC-04` — Swagger descreve o envelope; `typecheck`, `lint` e `test` passam.
- [x] `AC-05` — ADR, arquitetura, AGENTS, `TASK-004` e CHANGELOG reconciliados.

## Comandos de validação planejados

- `pnpm --filter @bora-marca/contracts test`.
- `pnpm --filter @bora-marca/api typecheck`, `lint` e `test` com PostgreSQL real.
- `make validate`.

## Riscos e decisões

- Mudança incompatível de formato de sucesso; aceitável porque nenhum cliente consome a API ainda.
- Sem `message` de sucesso: texto de interface pertence ao cliente.

## Progress log

- `2026-12-15` — Task criada a pedido do usuário para padronizar respostas; iniciada em `in_progress`.
- `2026-12-15` — Envelope aplicado a todo `/api/v1`; `admin/role-assignments` migrado para `PageResult`. De passagem, o decorator `@IdempotencyKey()` passou a reutilizar `IDEMPOTENCY_KEY_HEADER` do contracts em vez de uma constante duplicada. Concluída.

## Evidências de conclusão

- Código: `packages/contracts/src/envelope.ts` (+ `envelope.test.ts`), `pagination.ts`; `apps/api/src/common/{page.ts, response-envelope.interceptor.ts, openapi.ts}`, `app.module.ts`, módulo `admin` (listagem).
- Testes: contracts 3 arquivos / 18 testes; API 15 arquivos / 78 testes com PostgreSQL real, incluindo `response-envelope.interceptor.test.ts` (DTO, vazio, `PageResult`, `toPage`) e integração ajustada (`data`/`meta.requestId` igual ao `x-request-id`, paginação por `meta.page` sem repetir itens, `/api/auth/ok` sem envelope, Swagger da listagem com `data`/`meta`/`page`).
- Quality gates: build, lint, typecheck, test, `check:schema`, `check:boundaries`, `check:secrets` passaram; o prettier da raiz acusou somente `.claude/settings.local.json` (local, fora do git); arquivos alterados passam no prettier; `git diff --check` limpo.
- Documentação: [ADR 0015](../adr/0015-api-response-envelope.md), ARCHITECTURE §9.3/§11.3, AGENTS §9, `TASK-004` (`CLIENT-08a`) e CHANGELOG.
