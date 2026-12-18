import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const quotes = join(import.meta.dirname, '../src/modules/quotes');
const read = (name: string) => readFileSync(join(quotes, name), 'utf8');

describe('prioridade de convite não muda propostas nem aceite', () => {
  it('só o convite do pedido aberto consulta o plano; ordem, elegibilidade e aceite não', () => {
    for (const file of [
      'request.repository.ts',
      'invitation.repository.ts',
      'request.service.ts',
    ]) {
      expect(read(file), file).not.toMatch(/entitlement|professional_plus|quoteLead/i);
    }
    expect(read('open-request-fanout.sweep.ts')).toMatch(/quoteLead/);
    expect(read('open-request.service.ts')).not.toMatch(/quoteLead/);
  });
});
