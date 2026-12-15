import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const guard = fileURLToPath(new URL('./guard-dev-only.sh', import.meta.url));
const waiter = fileURLToPath(new URL('./wait-for-postgres.sh', import.meta.url));

const baseEnv = { PATH: process.env.PATH, HOME: process.env.HOME };
const devEnv = {
  ...baseEnv,
  APP_ENV: 'development',
  POSTGRES_HOST: 'localhost',
  POSTGRES_DB: 'bora_marca',
};

const run = (script, args, env, input) =>
  spawnSync('bash', [script, ...args], {
    env,
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

test('guard recusa fora de APP_ENV=development', () => {
  for (const appEnv of [undefined, '', 'production', 'staging', 'ci']) {
    const env = { ...devEnv };
    if (appEnv === undefined) delete env.APP_ENV;
    else env.APP_ENV = appEnv;
    const r = run(guard, ['db-reset', '--confirm-destructive'], {
      ...env,
      CONFIRM_DB_NAME: 'bora_marca',
    });
    assert.equal(r.status, 1, `APP_ENV=${String(appEnv)} deveria falhar`);
    assert.match(r.stderr, /APP_ENV/);
  }
});

test('guard recusa banco remoto', () => {
  const r = run(guard, ['db-seed'], { ...devEnv, POSTGRES_HOST: 'db.prod.example.com' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /não é local/);
});

test('guard exige confirmação destrutiva e rejeita nome errado', () => {
  const semConfirmacao = run(guard, ['db-reset', '--confirm-destructive'], devEnv);
  assert.equal(semConfirmacao.status, 1);
  assert.match(semConfirmacao.stderr, /confirmação necessária/);

  const errada = run(guard, ['db-reset', '--confirm-destructive'], {
    ...devEnv,
    CONFIRM_DB_NAME: 'outro_banco',
  });
  assert.equal(errada.status, 1);
  assert.match(errada.stderr, /confirmação incorreta/);
});

test('guard aceita desenvolvimento local com confirmação correta', () => {
  const r = run(guard, ['db-reset', '--confirm-destructive'], {
    ...devEnv,
    CONFIRM_DB_NAME: 'bora_marca',
  });
  assert.equal(r.status, 0, r.stderr);
  const seed = run(guard, ['db-seed'], devEnv);
  assert.equal(seed.status, 0, seed.stderr);
});

function fakeDocker(health) {
  const dir = mkdtempSync(join(tmpdir(), 'fake-docker-'));
  const bin = join(dir, 'docker');
  writeFileSync(
    bin,
    `#!/usr/bin/env bash
if [ "$1" = "compose" ] && [ "$2" = "ps" ]; then echo abc123; exit 0; fi
if [ "$1" = "inspect" ]; then echo ${health}; exit 0; fi
exit 1
`,
  );
  chmodSync(bin, 0o755);
  return dir;
}

test('wait-for-postgres retorna sucesso quando o container fica healthy', () => {
  const dir = fakeDocker('healthy');
  const r = run(waiter, ['5'], { ...baseEnv, PATH: `${dir}:${process.env.PATH}` });
  assert.equal(r.status, 0, r.stderr);
});

test('wait-for-postgres estoura o timeout com container unhealthy', () => {
  const dir = fakeDocker('starting');
  const r = run(waiter, ['2'], { ...baseEnv, PATH: `${dir}:${process.env.PATH}` });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /não ficou saudável/);
});

// Regressão: o Makefile incluía o .env com `include`, e em make a atribuição do arquivo vence o
// ambiente. `APP_ENV=ci make db-reset` passava pelo guard e recriava o banco.
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

function makeFixture() {
  const dir = mkdtempSync(join(tmpdir(), 'make-guard-'));
  const envFile = join(dir, '.env');
  writeFileSync(
    envFile,
    'APP_ENV=development\nPOSTGRES_HOST=localhost\nPOSTGRES_USER=bora_marca\nPOSTGRES_DB=bora_marca\nDATABASE_URL=postgres://bora_marca@localhost:5432/bora_marca\n',
  );
  const calls = join(dir, 'docker-calls.log');
  const bin = join(dir, 'docker');
  writeFileSync(bin, `#!/usr/bin/env bash\necho "$*" >> "${calls}"\nexit 0\n`);
  chmodSync(bin, 0o755);
  // pnpm falso: o reset termina chamando o runner de migrations da API.
  const pnpm = join(dir, 'pnpm');
  writeFileSync(pnpm, `#!/usr/bin/env bash\necho "pnpm $*" >> "${calls}"\nexit 0\n`);
  chmodSync(pnpm, 0o755);
  return { dir, envFile, calls };
}

const runMake = (target, env) =>
  spawnSync('make', ['--no-print-directory', '-C', repoRoot, target], {
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

const dockerCalls = (calls) => {
  const r = spawnSync('cat', [calls], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout : '';
};

test('make db-reset respeita APP_ENV do ambiente acima do .env', () => {
  for (const appEnv of ['ci', 'production', 'staging']) {
    const { dir, envFile, calls } = makeFixture();
    const r = runMake('db-reset', {
      ...baseEnv,
      PATH: `${dir}:${process.env.PATH}`,
      ENV_FILE: envFile,
      APP_ENV: appEnv,
      CONFIRM_DB_NAME: 'bora_marca',
    });
    assert.notEqual(r.status, 0, `APP_ENV=${appEnv} deveria falhar`);
    assert.match(r.stderr, new RegExp(`APP_ENV='${appEnv}'`));
    assert.equal(dockerCalls(calls), '', 'nenhum comando docker pode rodar');
  }
});

test('make db-reset recusa host remoto vindo do ambiente', () => {
  const { dir, envFile, calls } = makeFixture();
  const r = runMake('db-reset', {
    ...baseEnv,
    PATH: `${dir}:${process.env.PATH}`,
    ENV_FILE: envFile,
    POSTGRES_HOST: 'db.prod.example.com',
    CONFIRM_DB_NAME: 'bora_marca',
  });
  assert.notEqual(r.status, 0);
  assert.equal(dockerCalls(calls), '');
});

test('make db-reset em desenvolvimento usa o .env e recria o banco', () => {
  const { dir, envFile, calls } = makeFixture();
  const r = runMake('db-reset', {
    ...baseEnv,
    PATH: `${dir}:${process.env.PATH}`,
    ENV_FILE: envFile,
    CONFIRM_DB_NAME: 'bora_marca',
  });
  assert.equal(r.status, 0, r.stderr);
  const log = dockerCalls(calls);
  assert.match(log, /DROP DATABASE IF EXISTS "bora_marca"/);
  assert.match(log, /CREATE DATABASE "bora_marca"/);
  assert.match(log, /pnpm .*--filter @bora-marca\/api run db:migrate/);
});
