---
task_id: TASK-002
title: Monorepo foundation
status: done
phase: PHASE-002
depends_on:
  - TASK-001
requirements:
  - NFR-RELIABILITY-002
  - RISK-SCOPE-001
implementation_status: completed
branch_suggestion: feat/TASK-002-monorepo-foundation
---

# TASK-002 — Monorepo foundation

## Objetivo

Criar uma base reproduzível de monorepo e automação para suportar API, clientes, contratos, testes e ambientes sem antecipar regras de negócio.

## Contexto

A arquitetura escolhe pnpm workspaces, Turborepo, TypeScript `strict`, ESM e uma única lockfile. Node.js LTS, pnpm e demais versões de base ainda não foram fixados. Não existem `Makefile`, arquivos Compose ou pipeline; todos os comandos abaixo são planejados até esta task ser concluída.

O ambiente local deve permanecer pequeno: somente PostgreSQL em Docker, com processos de aplicação no host. Redis não entra no Compose local; testes distribuídos reais pertencem ao CI e aos ambientes posteriores.

## Dependências

- [TASK-001](TASK-001-documentation-foundation.md): documentação verificada e status `done`; só então esta task pode mudar para `ready`.
- A escolha de releases LTS e ferramentas deve ser registrada nos manifests/toolchain e lockfile durante esta task, sem presumir números na documentação atual.

## Escopo

- Inicializar pnpm workspaces, Turborepo, TypeScript `strict`, ESM e lockfile única.
- Fixar Node.js LTS e package manager com arquivos de toolchain e configuração de CI.
- Criar presets compartilhados sem segredos e boundaries básicos de dependência.
- Implementar Make shortcuts, Compose local de PostgreSQL, exemplos de ambiente e CI base.
- Ativar somente a documentação de comandos que tiver sido executada com sucesso.

## Não escopo

- Implementar NestJS, Better Auth, clientes, módulos de negócio ou migrations de domínio; isso ocorre nas tasks seguintes.
- Adicionar Redis, API, site, web, admin ou mobile ao `compose.yaml` local.
- Criar `compose.prod.yaml`, deploy remoto ou `make deploy`.
- Executar seed/reset fora de desenvolvimento ou permitir reset destrutivo sem guards.
- Introduzir publicidade, pagamentos, billing ou qualquer funcionalidade de produto.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 15.4 e 18: confiabilidade reproduzível, riscos e simplicidade do piloto.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 3, 6, 7 e 14: estrutura, ambientes, contratos dos targets e quality gates.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seção 10: seeds/reset restritos e migrations controladas nas tasks de dados.
- [ADR 0001](../adr/0001-monorepo-structure.md): workspaces, ESM, `strict`, lockfile e limites de dependência.
- [ADR 0002](../adr/0002-local-infrastructure.md): PostgreSQL local único e ausência de Redis local.
- [TASK-001](TASK-001-documentation-foundation.md): base documental e pendências verificadas.
- [ROADMAP](../ROADMAP.md), `PHASE-002`: entregáveis e critério de saída.

## Passos de implementação

1. - [x] `REPO-01` — Selecionar e fixar Node.js LTS, pnpm e versões iniciais de tooling; criar workspace, lockfile única, Turborepo e presets TypeScript ESM/`strict` com nomes de packages coerentes.
2. - [x] `REPO-02` — Configurar `packages/config` e `packages/contracts` mínimos, boundaries de importação e scripts base de `build`, `lint`, `typecheck` e `test`, sem código server-only em contratos.
3. - [x] `REPO-03` — Criar `compose.yaml` somente com PostgreSQL, healthcheck, volume de desenvolvimento e configuração por ambiente não secreta; validar a composição sem adicionar Redis.
4. - [x] `REPO-04` — Criar exemplos `.env.example` e regras de ignore para segredos, documentando variáveis obrigatórias e valores sintéticos sem credenciais reais.
5. - [x] `REPO-05` — Implementar `make help`, `make setup`, `make dev`, `make dev-down`, `make logs` e os agregadores `build`, `lint`, `typecheck`, `test` e `validate`, respeitando healthcheck e ordem documentada.
6. - [x] `REPO-06` — Implementar `make db-seed` e `make db-reset` como entrypoints protegidos para as tasks de dados, com guard de ambiente e confirmação destrutiva; não criar dados ou seeds de domínio nesta task.
7. - [x] `REPO-07` — Configurar CI base com instalação congelada, cache correto, execução dos quality gates e validação de boundaries/segredos; preparar serviços efêmeros reais sem usar `inline` como substituto de integração futura.
8. - [x] `REPO-08` — Executar setup e quality gates em ambiente limpo, testar falhas dos guards e atualizar `README.md`/`AGENTS.md` e docs afetados somente com comandos efetivamente disponíveis.

## Arquivos e módulos esperados

Todos os artefatos abaixo são planejados e ainda não existem:

- `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json` — workspace e orquestração.
- Arquivos de toolchain Node/pnpm — pins reproduzíveis.
- `packages/config/` — presets de TypeScript, lint, testes e tooling sem segredos.
- `packages/contracts/` — pacote isomórfico mínimo, sem Drizzle/Nest/Better Auth server.
- `compose.yaml` — somente PostgreSQL local com healthcheck e volume.
- `Makefile` — atalhos locais e quality gates planejados.
- `.env.example` e exemplos equivalentes por app quando aplicável — valores não secretos.
- Pipeline de CI e configuração de verificação — instalação e quality gates reproduzíveis.
- `README.md`, `AGENTS.md` e docs de comandos — ativação apenas do que foi comprovado.

## Critérios de aceite

- [x] `AC-01` — Uma instalação limpa usa os pins e a lockfile única, e os comandos base executam de forma reproduzível.
- [x] `AC-02` — TypeScript `strict`, ESM e boundaries impedem imports proibidos entre clientes, contratos e servidor.
- [x] `AC-03` — `compose.yaml` declara somente PostgreSQL; `make dev` aguarda healthcheck antes de qualquer etapa de banco/aplicação disponível.
- [x] `AC-04` — CI executa build, lint, typecheck e testes aplicáveis sem segredos no repositório e sem fingir integração BullMQ com `inline`.
- [x] `AC-05` — `make db-reset` falha fora de desenvolvimento e exige confirmação; nenhum seed/reset é acionado automaticamente.
- [x] `AC-06` — A documentação diferencia targets ainda não implementados e contém instruções executadas com sucesso, incluindo limitações do ambiente local.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até a implementação desta task:

- `pnpm install --frozen-lockfile` — comprovar instalação reproduzível com a toolchain fixada.
- `make setup` — validar toolchain e configuração local.
- `docker compose config` — validar o Compose local e confirmar que só PostgreSQL está declarado.
- `make build`, `make lint`, `make typecheck`, `make test` — executar quality gates individuais.
- `make validate` — executar a agregação completa em ambiente limpo.
- `make db-reset` em cenários de teste com ambiente inválido — comprovar rejeição sem apagar dados.
- Pipeline de CI — repetir os mesmos gates com cache e lockfile congelada.

## Riscos e decisões

- **Versões ainda abertas:** escolher Node.js/pnpm sem registro cria ambientes divergentes; pins e lockfile são parte obrigatória da entrega.
- **Targets antecipados:** criar documentação antes do comportamento pode induzir comandos inexistentes; ativação documental depende de execução real.
- **Entrypoints de seed sem schema:** `REPO-06` deve fornecer guards e integração mínima sem inventar tabelas; `TASK-003` e `TASK-005` ativarão os dados aplicáveis.
- **CI sem aplicações completas:** gates devem refletir o workspace existente e evitar sucesso falso por scripts vazios ou placeholders.
- **Infraestrutura excessiva:** adicionar Redis local violaria ADR 0002; testes distribuídos serão adicionados com Redis real em CI nas tasks de fila.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum workspace, target ou pipeline foi implementado.
- `2026-12-11` — `TASK-001` foi concluída com evidências e a Definition of Ready inicial foi atendida; esta task foi liberada para `ready`, sem iniciar implementação.
- `2026-12-14` — Implementação iniciada (`in_progress`): workspace, presets, `packages/contracts`, fronteiras (dependency-cruiser), varredura de segredos, Makefile, `compose.yaml`, `.env.example`, guards e CI escritos. `REPO-01`, `REPO-02`, `REPO-04`, `AC-01`, `AC-02` e `AC-05` comprovados; ver pendências abaixo.

- `2026-12-14` — Execução com Docker Desktop real (Node 24.24.0 via fnm, pnpm 12.29.0 via `corepack enable`): `docker compose config` lista só `postgres` (imagem `postgres:17-alpine`, porta em `127.0.0.1`); `make dev` subiu o container, aguardou `healthy`, rodou o stub de migrations e o `turbo run dev` sem tarefas; `make logs` e `make dev-down` funcionaram e o volume foi preservado. `REPO-03`, `REPO-05`, `REPO-06` e `AC-03` comprovados.
- `2026-12-14` — **Bug corrigido:** `APP_ENV=ci make db-reset` passava pelo guard e recriava o banco, porque `include .env` + `export` no Makefile sobrescrevia o ambiente (em make, atribuição de arquivo vence variável de ambiente). Os testes anteriores chamavam o guard direto, sem passar pelo `make`. O Makefile deixou de incluir o `.env`; `scripts/with-env.sh` carrega o `.env` só para variáveis ausentes e o reset foi movido para `scripts/db-reset.sh`. Novos testes executam `make db-reset` com docker falso e comprovam que nenhum comando docker roda com `APP_ENV` ci/production/staging ou host remoto. Confirmado também no Docker real: a tabela de prova sobreviveu ao `APP_ENV=ci` e sumiu no reset confirmado.
- `2026-12-14` — **Bug corrigido:** `check-secrets.mjs` só executava o scan quando `import.meta.url === file://${argv[1]}`; com espaço no caminho (`%20`) ou symlink (`/var` no macOS) a comparação falhava e o processo saía 0 sem verificar nada. Agora compara caminhos reais; novo teste executa o CLI a partir de um diretório com espaço e exige detecção. Os testes de scripts também passaram a usar `fileURLToPath` (falhavam no caminho do repositório com espaço).

- `2026-12-14` — Revisão do CI antes do primeiro push: `pnpm/action-setup@v4` não instala pnpm 11+ (suporte a pnpm 12 só a partir da v6.1.0), então o workflow falharia na instalação. Actions atualizadas para `actions/checkout@v7`, `pnpm/action-setup@v6` e `actions/setup-node@v7` (todas `node24`, versões conferidas nas releases oficiais), com passo `scripts/check-toolchain.sh` e `apt-get update` antes dos clientes de PostgreSQL/Redis. Simulação local: job `validate` em container `node:24-bookworm` a partir de cópia limpa só com arquivos versionáveis (`APP_ENV=ci`, corepack, `--frozen-lockfile`, build, lint, typecheck, test, boundaries e segredos, todos com saída 0); job `services` com `postgres:17-alpine` e `redis:7-alpine` usando os mesmos healthchecks, ambos `healthy`, `select 1` e `PONG` a partir de `ubuntu:24.04`. Simulação não substitui o runner real: `REPO-07`/`AC-04` seguem abertos até a primeira execução no GitHub.

- `2026-12-14` — Commit inicial `38b42cb` enviado a `origin/main` com autorização do usuário. Primeira execução do CI no GitHub concluída com sucesso nos dois jobs: [run 49436655355](https://github.com/lehnihon/bora-marca/actions/runs/49436655355) — `Quality gates` (checkout@v7, pnpm/action-setup@v6, setup-node@v7, toolchain, install congelado, build, lint, typecheck, testes, fronteiras, segredos) e `Serviços efêmeros (PostgreSQL + Redis)` (containers saudáveis, `select 1`, `PONG`). `REPO-07`, `REPO-08`, `AC-04` e `AC-06` comprovados; task concluída (`done`). `TASK-003` reavaliada e liberada para `ready`.

## Decisões tomadas na implementação

- **Node.js 24** (Active LTS) fixado em `.nvmrc` e `engines`; Node 26 também é LTS desde 2026-10-28, mas 24 tem janela de suporte até abril de 2028 e é a linha mais testada por Expo/Nest. Revisar quando as tasks de API e mobile fixarem versões.
- **pnpm 12.29.0** via `packageManager` (corepack) e **TypeScript 6.0.3**: o TypeScript 7 é o `latest`, mas `typescript-eslint` 8.76 só aceita `<6.1.0`.
- **ESLint 10**, **Vitest 5**, **Zod 4**, **Turborepo 2.11**, **dependency-cruiser 18** para as fronteiras.
- **CI em GitHub Actions**: o remoto `origin` aponta para o GitHub. Trocar de provedor só exige reescrever `.github/workflows/ci.yml`.
- `packages/contracts` começa com o schema de health, só para existir um teste real e não um pacote vazio.

## Pendências para fechar

Nenhuma.

## Evidências de conclusão

Concluída. Comprovado em cópia limpa do repositório com Node 24.24.0 e pnpm 12.29.0: `make setup` (instalação com lockfile congelada), `make validate` com saída 0 (build, lint, typecheck, 4 testes do contracts, 5 dos presets, 13 de scripts/guards/fronteiras, boundaries e segredos). Os guards de `make db-reset`/`db-seed` foram executados e recusam ambiente inválido, banco remoto e confirmação ausente ou errada. Em `2026-12-14`, com Docker: `make setup`, `docker compose config`, `make dev`, `make logs`, `make dev-down`, `make db-reset` (recusa com `APP_ENV=ci` e reset confirmado) e `make validate` com saída 0 (17 testes de scripts/guards/fronteiras/segredos). CI no GitHub: [run 49436655355](https://github.com/lehnihon/bora-marca/actions/runs/49436655355), os dois jobs com sucesso no commit `38b42cb`.
