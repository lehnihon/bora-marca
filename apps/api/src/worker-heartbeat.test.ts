import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { beat } from './worker-heartbeat.js';

describe('sinal de vida do worker', () => {
  it('só renova o arquivo com todas as dependências respondendo', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'beat-')), 'alive');
    expect(await beat(file, [() => true, () => Promise.resolve(false)])).toBe(false);
    expect(existsSync(file)).toBe(false);
    expect(await beat(file, [() => true])).toBe(true);
    expect(existsSync(file)).toBe(true);
  });
});
