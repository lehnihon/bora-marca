import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : path.endsWith('.ts') ? [path] : [];
  });
}

describe('créditos não afetam a busca nem o ranking', () => {
  it('nenhum arquivo de descoberta ou ranking lê créditos', () => {
    const root = join(import.meta.dirname, '../src/modules');
    const files = sources(join(root, 'catalog/discovery'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/credit/i);
    }
  });
});
