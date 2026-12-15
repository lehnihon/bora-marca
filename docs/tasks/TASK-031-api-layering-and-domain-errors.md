---
task_id: TASK-031
title: API layering and domain errors
status: done
phase: PHASE-003B
depends_on:
  - TASK-003
requirements:
  - NFR-SECURITY-001
implementation_status: completed
branch_suggestion: refactor/TASK-031-api-layering-and-domain-errors
---

# TASK-031 — API layering and domain errors

## Objetivo

Corrigir a separação de camadas da fundação de `apps/api` antes que os próximos domínios (mídia, localização, catálogo, pedidos, créditos) copiem o padrão: repositories só persistem, services aplicam regras e lançam erros de domínio sem dependência de HTTP, controllers só validam entrada, delegam e serializam. Registrar a decisão em ADR, arquitetura e AGENTS, e deixar as convenções equivalentes de reuso para os clientes da `TASK-004`.

## Contexto

Na `TASK-003`, `UserProfilesRepository.update` devolvia a string-sentinela `'invalid_quiet_hours'`, e `UserConsentsRepository.record` devolvia `{ status: 'key_reused' }`; o `UsersController` interpretava esses valores e montava o `422`/`409`. O módulo `users` não tinha service (ao contrário de `admin`), e os erros (`AppHttpError`) herdavam de `HttpException` do Nest, inutilizáveis pelo `worker.ts`. Parse de `Idempotency-Key`, cursor de paginação e leitura de `requestId` estavam inline e se repetiriam em cada domínio novo.

## Dependências

- [TASK-003](TASK-003-database-api-auth-foundation.md): fundação de `apps/api`, envelope de erro e contratos-base concluídos.

## Escopo

- `DomainError` sem import de `@nestjs/*`, factories genéricas e por módulo (`*.errors.ts`), mapeamento exaustivo `code → status` no `AllExceptionsFilter`.
- Código `service_unavailable` no contrato de erro para o `503` de readiness.
- `UsersService` com as regras do módulo `users`; regra pura de horário silencioso em `user-profile.rules.ts`; repositories sem regra nem string de status.
- Helpers reutilizáveis: `@IdempotencyKey()`, `@RequestId()`, cursor genérico, `definedFields()` e `DatabaseHealth`.
- Regras de lint que impedem repository de importar erros, controller de importar banco e uso de `HttpException` fora do filter.
- ADR 0014, ARCHITECTURE, AGENTS, `TASK-004` (convenções de cliente HTTP/erros nos clientes) e CHANGELOG.

## Não escopo

- Criar site, web, admin ou mobile (pertence à `TASK-004`).
- Alterar comportamento observável da API além do código `service_unavailable` no `503` de `/api/v1/ready`.
- Alterar schema, migrations ou rotas.

## Requisitos e referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 4.1 e 11.3 — controllers finos, persistência em repositories, envelope de erro.
- [ADR 0014](../adr/0014-api-layering-and-domain-errors.md) — camadas e erros de domínio.
- [TASK-003](TASK-003-database-api-auth-foundation.md) — código refatorado.

## Passos de implementação

1. - [x] `STEP-01` — `DomainError`, factories e filter com `STATUS_BY_CODE` exaustivo; `service_unavailable` no contrato.
2. - [x] `STEP-02` — Migrar `ZodPipe`, `SessionGuard`, `AdminRolesService` e readiness; remover `AppHttpError`.
3. - [x] `STEP-03` — `UsersService`, `users.errors.ts`, `user-profile.rules.ts`; repositories sem regra; controller fino.
4. - [x] `STEP-04` — `@IdempotencyKey()`, `@RequestId()`, cursor genérico, `definedFields()`, `DatabaseHealth`.
5. - [x] `STEP-05` — Regras de lint de camadas.
6. - [x] `STEP-06` — Testes unitários das regras/erros/helpers e integração existente sem alteração de status/código.
7. - [x] `STEP-07` — ADR 0014, arquitetura, AGENTS, `TASK-004`, CHANGELOG e evidências.

## Arquivos e módulos esperados

- `apps/api/src/common/errors.ts`, `cursor.ts`, `idempotency.decorator.ts`, `request-context.ts`, `all-exceptions.filter.ts`.
- `apps/api/src/modules/users/users.service.ts`, `users.errors.ts`, `user-profile.rules.ts`.
- `apps/api/src/modules/admin/admin-roles.errors.ts`.
- `apps/api/src/database/health.ts`, `database/patch.ts`.
- `packages/contracts/src/errors.ts`.
- `docs/adr/0014-api-layering-and-domain-errors.md`.

## Critérios de aceite

- [x] `AC-01` — Nenhum repository retorna string/union de status como canal de erro nem importa módulo de erros (lint).
- [x] `AC-02` — Respostas de erro existentes mantêm status e `code` (`422 quietHoursEndLocal`, `409 idempotency_key_reused`, `409/404/422` do admin) nos testes de integração com PostgreSQL real.
- [x] `AC-03` — `DomainError` não depende de `@nestjs/*`; todo `ApiErrorCode` tem status mapeado em tempo de compilação.
- [x] `AC-04` — `typecheck`, `lint` e `test` de `contracts` e `api` passam; `git diff --check` limpo.
- [x] `AC-05` — ADR, arquitetura, AGENTS, `TASK-004` e CHANGELOG reconciliados.

## Comandos de validação planejados

- `pnpm --filter @bora-marca/contracts test` — contrato de erro.
- `pnpm --filter @bora-marca/api typecheck`, `lint` e `test` — camadas, erros e integração com PostgreSQL real.
- `make validate` — quality gates do repositório.

## Riscos e decisões

- Mudar o código do `503` de readiness para `service_unavailable` é compatível para clientes (nenhum cliente existe) e documentado no contrato.
- Retornos-sentinela em string não são detectáveis por lint de forma confiável; ficam cobertos por ADR, AGENTS e review.

## Progress log

- `2026-12-15` — Task criada a partir da análise do retorno `'invalid_quiet_hours'` em `UserProfilesRepository`; iniciada em `in_progress`.
- `2026-12-15` — Refactor aplicado a `users`, `admin`, `health`, `auth` e `audit`. Além do escopo inicial, a busca/lock do usuário-alvo e o advisory lock saíram do `AdminRolesService` para o repository, e `AuditService` virou `AuditLogRepository` (é persistência; o lint de service acusou o import de schema). Concluída.

## Evidências de conclusão

- Código: `apps/api/src/common/{errors,cursor,idempotency.decorator}.ts`, `all-exceptions.filter.ts`, `modules/users/{users.service,users.errors,user-profile.rules}.ts`, `modules/admin/admin-roles.errors.ts`, `database/{health,patch}.ts`, `apps/api/eslint.config.js`; `packages/contracts/src/errors.ts` (`service_unavailable`).
- Testes novos: `all-exceptions.filter.test.ts` (mapa exaustivo, `DomainError`, Nest e erro desconhecido sem detalhe), `idempotency.decorator.test.ts`, `cursor.test.ts`, `patch.test.ts`, `user-profile.rules.test.ts`, `users.service.test.ts` (created/replay/reused).
- `pnpm --filter @bora-marca/contracts test`: 14 testes passando. `pnpm --filter @bora-marca/api test` com PostgreSQL real: 14 arquivos, 72 testes passando, incluindo os de integração inalterados (`422 quietHoursEndLocal`, `409 idempotency_key_reused`, admin `404/409/422`).
- `make validate`: build, lint, typecheck, test, `check:schema`, `check:boundaries` e `check:secrets` passaram. O `prettier --check` da raiz acusou somente `.claude/settings.local.json`, arquivo local da ferramenta ignorado pelo git e fora do escopo; os arquivos alterados passam no prettier. `git diff --check` limpo.
- Lint verificado com arquivos-sonda temporários: import de `common/errors` e `HttpException` num `*.repository.ts` e de `database/client` num `*.controller.ts` geraram 3 erros `no-restricted-imports`; sondas removidas.
- O `503 service_unavailable` de readiness é coberto pelo teste unitário do filter; não há teste de integração com o banco desligado.
- Documentação: [ADR 0014](../adr/0014-api-layering-and-domain-errors.md), ARCHITECTURE §4.1/§9.3/§11.3, AGENTS §9, `TASK-004` (`CLIENT-08a`, `AC-07c`) e CHANGELOG.
