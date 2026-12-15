/**
 * Fronteiras de dependência (ARCHITECTURE.md §3.1 e ADR 0001).
 * Cada regra existe para impedir um import específico; `make validate` falha se alguma for violada.
 */
const CLIENTS = '^apps/(site|web|admin|mobile)/';
// Aproximação por caminho resolvido (pnpm resolve para node_modules/.pnpm/.../node_modules/<pacote>).
// Better Auth: só os entrypoints de cliente (dist/client, dist/react...) são permitidos. Revisar na TASK-003/004.
const SERVER_ONLY =
  '(^|/)node_modules/((drizzle-orm|drizzle-kit|pg|postgres|ioredis|redis|bullmq|sharp)(/|$)|@nestjs/|@aws-sdk/|better-auth(/(?!dist/(client|react|types|vue|svelte))|$))';
('^(drizzle-orm|drizzle-kit|pg|postgres|ioredis|redis|bullmq|@nestjs/|better-auth(/(?!client|react)|$)|sharp|@aws-sdk/)');

const NPM = ['npm', 'npm-dev', 'npm-peer', 'npm-optional', 'npm-unknown', 'npm-no-pkg'];

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'contracts-sem-apps',
      comment: 'packages/contracts não depende de nenhuma aplicação.',
      severity: 'error',
      from: { path: '^packages/contracts/' },
      to: { path: '^apps/' },
    },
    {
      name: 'contracts-sem-server-only',
      comment:
        'packages/contracts é isomórfico: sem NestJS, Drizzle, Better Auth server ou infraestrutura.',
      severity: 'error',
      from: { path: '^packages/contracts/' },
      to: { path: SERVER_ONLY, dependencyTypes: NPM },
    },
    {
      name: 'brand-sem-apps',
      comment: 'packages/brand contém só tokens e assets; nunca depende de aplicações.',
      severity: 'error',
      from: { path: '^packages/brand/' },
      to: { path: '^apps/' },
    },
    {
      name: 'brand-sem-server-only',
      comment: 'packages/brand não contém código server-only.',
      severity: 'error',
      from: { path: '^packages/brand/' },
      to: { path: SERVER_ONLY, dependencyTypes: NPM },
    },
    {
      name: 'config-sem-apps',
      comment: 'packages/config é tooling e não depende de aplicações.',
      severity: 'error',
      from: { path: '^packages/config/' },
      to: { path: '^apps/' },
    },
    {
      name: 'clientes-sem-server-only',
      comment:
        'Site, web, admin e mobile nunca importam banco, filas, Better Auth server ou segredos.',
      severity: 'error',
      from: { path: CLIENTS },
      to: { path: SERVER_ONLY, dependencyTypes: NPM },
    },
    {
      name: 'clientes-sem-api',
      comment: 'Clientes consomem a API por HTTP e contratos, nunca importando apps/api.',
      severity: 'error',
      from: { path: CLIENTS },
      to: { path: '^apps/api/' },
    },
    {
      name: 'apps-sem-apps',
      comment: 'Aplicações não importam código umas das outras.',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/([^/]+)/', pathNot: '^apps/$1/' },
    },
    {
      name: 'sem-ciclos',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|\\.next|\\.turbo|coverage)/' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
