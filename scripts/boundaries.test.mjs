import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const config = join(root, '.dependency-cruiser.cjs');
const depcruise = join(root, 'node_modules/.bin/depcruise');

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'boundaries-'));
  mkdirSync(join(dir, 'packages'));
  mkdirSync(join(dir, 'apps'));
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

function cruise(dir) {
  return spawnSync(depcruise, ['--config', config, 'packages', 'apps'], {
    cwd: dir,
    encoding: 'utf8',
  });
}

test('contracts importando uma aplicação é rejeitado', () => {
  const dir = fixture({
    'packages/contracts/src/a.ts': "import '../../../apps/web/lib/x';\nexport {};\n",
    'apps/web/lib/x.ts': 'export const x = 1;\n',
  });
  const r = cruise(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /contracts-sem-apps/);
});

test('cliente importando apps/api é rejeitado', () => {
  const dir = fixture({
    'apps/web/lib/a.ts': "import '../../api/src/main';\nexport {};\n",
    'apps/api/src/main.ts': 'export const main = 1;\n',
  });
  const r = cruise(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /clientes-sem-api/);
});

test('cliente importando código server-only (drizzle-orm) é rejeitado', () => {
  const dir = fixture({
    'apps/web/lib/a.ts': "import 'drizzle-orm';\nexport {};\n",
    'node_modules/drizzle-orm/package.json':
      '{"name":"drizzle-orm","version":"0.0.0","main":"index.js"}',
    'node_modules/drizzle-orm/index.js': 'module.exports = {};\n',
  });
  const r = cruise(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /clientes-sem-server-only/);
});

test('imports permitidos passam', () => {
  const dir = fixture({
    'apps/web/lib/a.ts': "import '../../../packages/contracts/src/index';\nexport {};\n",
    'packages/contracts/src/index.ts': 'export const x = 1;\n',
  });
  const r = cruise(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
