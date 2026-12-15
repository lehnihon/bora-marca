import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

test('preset base é strict e ESM (NodeNext)', () => {
  const { compilerOptions } = read('../typescript/base.json');
  assert.equal(compilerOptions.strict, true);
  assert.equal(compilerOptions.module, 'NodeNext');
  assert.equal(compilerOptions.moduleResolution, 'NodeNext');
  assert.equal(compilerOptions.verbatimModuleSyntax, true);
});

test('presets node e library herdam o base sem afrouxar strict', () => {
  for (const file of ['../typescript/node.json', '../typescript/library.json']) {
    const preset = read(file);
    assert.equal(preset.extends, './base.json');
    assert.notEqual(preset.compilerOptions?.strict, false);
  }
});

test('preset library não injeta tipos de Node em pacotes isomórficos', () => {
  assert.deepEqual(read('../typescript/library.json').compilerOptions.types, []);
});

test('preset de lint carrega e exporta configuração', async () => {
  const mod = await import('../eslint/index.js');
  assert.ok(Array.isArray(mod.base));
  assert.ok(mod.base.length > 0);
});

test('presets não contêm valores com formato de segredo', () => {
  const files = [
    '../typescript/base.json',
    '../typescript/node.json',
    '../typescript/library.json',
  ];
  for (const file of files) {
    const raw = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(raw, /(password|secret|token|api[_-]?key)\s*"?\s*:/i);
  }
});
