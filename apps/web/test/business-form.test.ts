import { updateBusinessRequestSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { businessFormSchema, toUpdateBusinessRequest } from '../screens/business/business-form';

const values = {
  name: ' Elétrica Exemplo ',
  description: '  ',
  phone: '11987654321',
  categories: { eletrica: true, encanamento: false },
};

describe('formulário do negócio', () => {
  it('monta o DTO canônico', () => {
    const request = toUpdateBusinessRequest(values, 3);
    expect(request).toEqual({
      version: 3,
      name: 'Elétrica Exemplo',
      description: null,
      phoneE164: '+5511987654321',
      quoteCategorySlugs: ['eletrica'],
    });
    expect(updateBusinessRequestSchema.safeParse(request).success).toBe(true);
  });

  it('exige ao menos um serviço', () => {
    expect(businessFormSchema.safeParse({ ...values, categories: {} }).success).toBe(false);
  });
});
