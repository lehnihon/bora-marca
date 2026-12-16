import { describe, expect, it } from 'vitest';

import { isCnpj } from './claims.js';

describe('isCnpj', () => {
  it('confere os dígitos do CNPJ numérico e do alfanumérico', () => {
    expect(isCnpj('11222333000181')).toBe(true);
    expect(isCnpj('12ABC34501DE35')).toBe(true);
    expect(isCnpj('11222333000182')).toBe(false);
    expect(isCnpj('11111111111111')).toBe(false);
    expect(isCnpj('11.222.333/0001-81')).toBe(false);
  });
});
