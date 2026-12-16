import { describe, expect, it } from 'vitest';

import { evidenceFormSchema, toEvidence } from '../screens/claims/claim-forms';

describe('comprovação por CNPJ', () => {
  const values = {
    cnpj: '11.222.333/0001-81',
    note: 'Sou a pessoa responsável.',
    evidenceMediaId: '00000000-0000-4000-8000-000000000001',
  };

  it('aceita o CNPJ pontuado e envia só letras e números', () => {
    expect(evidenceFormSchema.safeParse(values).success).toBe(true);
    expect(toEvidence(values).cnpj).toBe('11222333000181');
  });

  it('recusa CNPJ errado e envio sem arquivo', () => {
    expect(evidenceFormSchema.safeParse({ ...values, cnpj: '11.222.333/0001-00' }).success).toBe(
      false,
    );
    expect(evidenceFormSchema.safeParse({ ...values, evidenceMediaId: '' }).success).toBe(false);
  });
});
