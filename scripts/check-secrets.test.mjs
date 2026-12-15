import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isForbiddenEnvFile, scanContent } from './check-secrets.mjs';

test('bloqueia .env e variantes, mas permite .env.example', () => {
  assert.equal(isForbiddenEnvFile('.env'), true);
  assert.equal(isForbiddenEnvFile('apps/api/.env.local'), true);
  assert.equal(isForbiddenEnvFile('.env.example'), false);
  assert.equal(isForbiddenEnvFile('apps/api/.env.example'), false);
});

test('detecta chave privada, AWS key e URL com senha remota', () => {
  assert.equal(scanContent('a', '-----BEGIN ' + 'PRIVATE KEY-----').length, 1);
  assert.equal(scanContent('a', 'key=AKIA' + 'ABCDEFGHIJKLMNOP').length, 1);
  assert.equal(scanContent('a', 'postgres://user:supersecret' + '@db.example.com/app').length, 1);
});

test('aceita URL local de desenvolvimento e placeholders', () => {
  assert.equal(scanContent('a', 'postgresql://u:devpassword@localhost:5432/db').length, 0);
  assert.equal(scanContent('a', 'postgresql://u:${POSTGRES_PASSWORD}@postgres:5432/db').length, 0);
  assert.equal(scanContent('a', 'texto comum sem credenciais').length, 0);
});

// Regressão: o entrypoint comparava import.meta.url com `file://${argv[1]}` e, em caminhos com
// espaço, o scan nunca rodava e o processo saía 0.
test('CLI executa o scan a partir de um caminho com espaço', async () => {
  const { spawnSync } = await import('node:child_process');
  const { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');

  const dir = join(mkdtempSync(join(tmpdir(), 'secrets-')), 'com espaço');
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  const cli = join(dir, 'scripts', 'check-secrets.mjs');
  copyFileSync(fileURLToPath(new URL('./check-secrets.mjs', import.meta.url)), cli);
  spawnSync('git', ['init', '-q'], { cwd: dir });
  writeFileSync(join(dir, 'leak.txt'), `k=AKIA${'ABCDEFGHIJKLMNOP'}\n`);

  const r = spawnSync(process.execPath, [cli], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /AWS access key/);
});
