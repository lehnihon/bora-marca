---
task_id: TASK-003
title: Database, API and auth foundation
status: done
phase: PHASE-003
depends_on:
  - TASK-002
requirements:
  - FR-ACCOUNT-001
  - FR-ACCOUNT-002
  - FR-ACCOUNT-003
  - FR-ACCOUNT-004
  - NFR-SECURITY-001
  - NFR-SECURITY-002
implementation_status: completed
branch_suggestion: feat/TASK-003-database-api-auth-foundation
---

# TASK-003 — Database, API and auth foundation

## Objetivo

Construir a fundação de API, PostgreSQL/Drizzle, autenticação Better Auth e autorização por recurso para que os módulos de domínio e clientes evoluam sobre contratos seguros.

## Contexto

A API-alvo usa NestJS 12 ESM, TypeScript `strict`, Drizzle ORM e Better Auth com Drizzle adapter. Recursos de negócio ficam em `/api/v1`, autenticação em `/api/auth/*` e Swagger em `/api/docs`. A composição concreta Better Auth/NestJS deve usar APIs oficiais suportadas; nenhuma integração comunitária está presumida.

O Better Auth é o único dono de `user`, `session`, `account` e `verification`. A aplicação possui as demais tabelas. O mesmo `user` pode agir como cliente e como membro de negócio, sem `user_type` excludente; o RBAC inicial `customer`, `provider`, `business_staff` e `admin` sempre é combinado com membership/ownership.

## Dependências

- [TASK-002](TASK-002-monorepo-foundation.md): toolchain, workspaces, Make, Compose PostgreSQL e CI base concluídos.
- Versões/plugins Better Auth e a integração NestJS serão fixados nesta task com revisão de compatibilidade; fornecedores externos de identidade não serão adicionados.

## Escopo

- Criar `apps/api` com entrypoints HTTP e worker separados, ainda sem domínios comerciais completos.
- Configurar Drizzle/PostgreSQL, schema agregado, migrations controladas e seeds sintéticos de desenvolvimento.
- Gerar o schema Better Auth e implementar identidade, sessões, recuperação e verificação de contato configurada.
- Adicionar Zod, DTOs/contratos, envelope de erros, Swagger e políticas de autorização-base.
- Testar autenticação, sessões, CORS/CSRF, rate limits, ownership e migrations em PostgreSQL real.

## Não escopo

- Implementar catálogo, claims, agendamentos, quotes, orders, tracking, reviews ou planos.
- Criar os clientes web/admin/mobile; seus clientes de autenticação pertencem a `TASK-004`.
- Editar manualmente tabelas geradas pelo Better Auth ou duplicar senhas/sessões em tabelas próprias.
- Executar migrations automaticamente em cada réplica ou seed/reset em staging/produção.
- Escolher pacote comunitário Nest/Better Auth sem avaliação e decisão explícita.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 5.2 e 9.1: `FR-ACCOUNT-001`–`004`, papéis e mesma conta para cliente/fornecedor.
- [PRD.md](../../PRD.md), seção 15.1: `NFR-SECURITY-001`–`005` e proteção de credenciais.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 4.1, 8, 11, 13 e 14: API, auth, erros, migrations e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 2, 4.1, 4.13 e 10: ownership gerado, `user_profiles`, `user_consents`, RBAC e seeds.
- [ADR 0004](../adr/0004-authentication.md): Better Auth, cookies, origins, RBAC e resource ownership.
- [ADR 0001](../adr/0001-monorepo-structure.md): API ESM e limites de pacotes.
- [ADR 0002](../adr/0002-local-infrastructure.md): migrations controladas e ambientes.
- [TASK-002](TASK-002-monorepo-foundation.md): infraestrutura de execução consumida.
- [ROADMAP](../ROADMAP.md), `PHASE-003`: critério de saída.

## Passos de implementação

1. - [x] `API-01` — Criar `apps/api` NestJS 12 ESM com `main.ts` e `worker.ts` separados, configuração validada, health/readiness e composição modular sem duplicar regras entre entrypoints.
2. - [x] `API-02` — Configurar Drizzle/PostgreSQL, conexão server-only, migrations versionadas e runner controlado; ativar seeds determinísticos sintéticos apenas para desenvolvimento e testes.
3. - [x] `API-03` — Fixar Better Auth e plugins, integrar oficialmente ao NestJS, gerar o schema de auth com Drizzle adapter, revisar o diff e manter suas definições separadas das tabelas de aplicação.
4. - [x] `API-04` — Implementar `/api/auth/*`, cadastro/login/logout/recuperação e verificação de contato com cookies/configuração segura, `trustedOrigins`, CORS allowlist, CSRF e rate limits.
5. - [x] `API-05` — Criar `user_profiles`, `user_consents`, atribuições administrativas e políticas-base de `customer`, `provider`, `business_staff` e `admin`, preservando FKs compatíveis com o tipo gerado de `user.id`.
6. - [x] `API-06` — Estabelecer `/api/v1`, DTOs Zod em `packages/contracts`, validação independente no backend, envelope de erros com `requestId`/`fieldErrors`, paginação e convenções de idempotência.
7. - [x] `API-07` — Publicar Swagger/OpenAPI em `/api/docs`, alinhar serialização aos contratos e definir proteção/desabilitação para produção sem expor internals.
8. - [x] `API-08` — Adicionar testes unitários, HTTP e integração PostgreSQL para registro/sessão/revogação, contatos, CSRF/CORS, rate limit, migrations e negação de acesso cruzado por papel/recurso.
9. - [x] `API-09` — Executar quality gates e migrations em banco limpo e em upgrade, revisar logs contra vazamento de segredos e atualizar schema/arquitetura/comandos apenas com diffs comprovados.

## Arquivos e módulos esperados

Todos os caminhos de implementação são planejados:

- `apps/api/src/main.ts` e `apps/api/src/worker.ts` — entrypoints separados.
- `apps/api/src/modules/auth/` — composição Better Auth, guards e sessões.
- `apps/api/src/modules/users/` — perfil, contatos e consentimentos permitidos.
- `apps/api/src/modules/admin/` e `apps/api/src/modules/audit/` — papéis administrativos e auditoria-base.
- `apps/api/src/database/` — schema agregado, conexão e migrations.
- Schema gerado de auth em área separada — ownership exclusivo do Better Auth.
- Seeds e fixtures sintéticos de desenvolvimento/teste — sem dados reais ou credenciais reutilizáveis.
- `packages/contracts/` — DTOs Zod, erros e tipos isomórficos iniciais.
- Configuração Drizzle, Swagger e testes — artefatos de suporte da API.

## Critérios de aceite

- [x] `AC-01` — Cadastro, login, recuperação, logout, expiração e revogação funcionam nos contratos definidos, sem credenciais/tokens em logs.
- [x] `AC-02` — `/api/auth/*`, `/api/v1` e `/api/docs` possuem responsabilidades separadas, e Swagger não expõe configuração indevida.
- [x] `AC-03` — O schema gerado pelo Better Auth permanece sem edição manual paralela; migrations e FKs usam o tipo real de `user.id`.
- [x] `AC-04` — Toda rota protegida combina papel e ownership/escopo; testes negam acesso entre usuários e recursos do mesmo papel.
- [x] `AC-05` — Zod valida entradas no servidor e respostas `422` possuem `fieldErrors` endereçáveis sem stack traces.
- [x] `AC-06` — Migrations e seeds aplicáveis passam em PostgreSQL real; seeds são idempotentes/sintéticos e nenhum startup de réplica executa migration automática.
- [x] `AC-07` — Quality gates, testes de auth e documentação de ambiente/comandos foram executados e reconciliados.

## Comandos de validação

Executados com sucesso em `2026-12-14` (Node 24.24.0, pnpm 12.29.0, PostgreSQL 17 local via `make dev`):

- `make validate` — build, lint, typecheck, testes (API 59, contratos 14, config 5, scripts 17), `check:schema`, fronteiras e segredos.
- `pnpm --filter @bora-marca/api test` — unitários, HTTP e integração em PostgreSQL real (banco descartável por execução).
- `pnpm --filter @bora-marca/contracts test` — DTOs, primitivos, envelope de erros e paginação.
- `pnpm --filter @bora-marca/api auth:check` e `db:check` — schema de auth idêntico ao gerador e migrations em dia; ambos reprovaram de propósito com uma edição manual e uma coluna sem migration.
- `pnpm --filter @bora-marca/api db:migrate` — banco local limpo, reexecução sem efeito e upgrade (teste `database.test.ts`).
- `make db-seed` — duas execuções seguidas (4 criados, depois 0) e recusa com `APP_ENV=ci`.

## Riscos e decisões

- **Integração NestJS/Better Auth:** compatibilidade ESM e handler/guards deve ser provada com APIs oficiais; uma dependência comunitária exigiria avaliação e decisão própria.
- **Schema gerado instável entre upgrades:** regeneração e diff são obrigatórios; correções manuais podem quebrar auth e FKs.
- **Papéis divergentes entre documentos:** membership `owner`/`manager` representa `provider_owner` no PRD e capacidade `provider` na arquitetura; `staff` representa `provider_staff`/`business_staff`. A implementação deve documentar esse mapeamento sem criar contas excludentes.
- **Dados pessoais em seeds/logs:** somente fixtures sintéticas e redaction; testes devem procurar vazamento de cookies, tokens e segredos.
- **Swagger em produção:** exposição pública indevida será evitada por configuração de deployment, não por obscurecimento parcial.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhuma API, tabela física ou autenticação foi implementada.
- `2026-12-14` — `TASK-002` concluída com CI verde; dependência atendida e task liberada para `ready`, sem iniciar implementação.
- `2026-12-14` — Implementação iniciada (`in_progress`) a pedido do usuário.
- `2026-12-14` — `apps/api` criado: NestJS 12.6.3 ESM, Drizzle 0.45.4, Better Auth 1.7.30 (sem plugins) e Zod 4. Composição Better Auth/Nest com APIs oficiais (`toNodeHandler` + guard global com `auth.api.getSession`), sem pacote comunitário.
- `2026-12-14` — Testes de integração acharam e levaram a corrigir: login CSRF em `/api/auth/*` (origem externa sem cookie era aceita), cursor de paginação que repetia itens (microssegundos do PostgreSQL vs milissegundos do JS), revogação simultânea entre dois admins que podia zerar os admins (agora advisory lock + reconferência do ator) e migrations que travavam com pool de uma conexão.
- `2026-12-14` — Políticas-base de negócio (`owner`/`manager` → `provider`, `staff` → `business_staff`) implementadas como regra pura testada; a tabela `business_members` e o uso nas rotas ficam com a `TASK-005`.
- `2026-12-14` — Todos os passos e critérios com evidência local. Falta só a execução real do CI com o PostgreSQL de serviço, que depende de commit/push autorizado pelo usuário; a simulação em container Linux limpo passou em build, lint, typecheck, testes, schema e fronteiras.
- `2026-12-14` — Commit `2733b18` enviado a `main` com autorização do usuário. CI [run 49444532480](https://github.com/lehnihon/bora-marca/actions/runs/49444532480) verde nos dois jobs (quality gates com PostgreSQL de serviço; serviços efêmeros). Task concluída (`done`); dependentes diretas reavaliadas: `TASK-004`, `TASK-021` e `TASK-022` passam a `ready`.

## Evidências de conclusão

- **CI real:** [run 49444532480](https://github.com/lehnihon/bora-marca/actions/runs/49444532480), commit `2733b18`, todos os jobs com sucesso.

- **Schema de auth gerado e revisado:** `apps/api/src/database/schema/auth.generated.ts` (gerador `auth@1.7.30`), conferido por `auth:check` no CI. Exceção de `timestamp` sem timezone registrada em [DATABASE_SCHEMA §2.3](../../DATABASE_SCHEMA.md#23-better-auth-e-drizzle).
- **Migrations:** `apps/api/drizzle/0000_task003_auth_and_identity.sql` e `0001_task003_append_only_guards.sql`; `test/database.test.ts` cobre banco limpo, execução concorrente, reexecução, upgrade com dados, constraints, FKs e triggers append-only.
- **Seeds:** `apps/api/src/database/seed.ts` e `seed-data.ts`, só sintéticos e idempotentes; `make db-seed` executado duas vezes.
- **Auth (AC-01):** `test/auth.test.ts`, 20 testes: cadastro com verificação, login sem verificação recusado, sem enumeração, logout, expiração, revogação, reset de uso único com revogação de sessões, atributos de cookie, CORS/CSRF, rate limits (inclusive com `X-Forwarded-For` forjado) e ausência de senha, token ou cookie nos logs.
- **Fronteiras e Swagger (AC-02):** `test/platform.test.ts`: `/api/auth/*`, `/api/v1` e `/api/docs` separados; OpenAPI sem segredo nem URL de banco; Swagger desligável; worker sobe sem HTTP.
- **Autorização (AC-04):** `test/users.test.ts` e `test/admin.test.ts` negam acesso entre usuários do mesmo papel (troca de id na URL), entre papéis administrativos, com sessão administrativa antiga e em revogações simultâneas; `business-policies.test.ts` nega acesso entre negócios do mesmo papel.
- **Validação (AC-05):** respostas `422` com `fieldErrors` por campo e `requestId`, sem stack trace; contratos em `packages/contracts/src/foundation.test.ts`.
- **Gates (AC-07):** `make validate` com saída 0; documentação de ambiente e comandos reconciliada em README §7, ARCHITECTURE §1, §8, §13 e `.env.example`.
