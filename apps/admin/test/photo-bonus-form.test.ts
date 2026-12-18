import { grantPhotoBonusSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { photoBonusFormSchema, toPhotoBonus } from '../screens/subscriptions/subscription-forms';

const valid = {
  businessSlug: ' loja-a ',
  amount: '2',
  days: '7',
  reason: 'Campanha de lançamento',
};

describe('fotos extras temporárias', () => {
  it('o formulário vira o contrato canônico, com números e sem espaços', () => {
    const parsed = photoBonusFormSchema.parse(valid);
    const body = toPhotoBonus(parsed);
    expect(body).toEqual({
      businessSlug: 'loja-a',
      amount: 2,
      days: 7,
      reason: 'Campanha de lançamento',
    });
    expect(grantPhotoBonusSchema.safeParse(body).success).toBe(true);
  });

  it('recusa mais de 2 fotos, mais de 7 dias e motivo curto', () => {
    expect(photoBonusFormSchema.safeParse({ ...valid, amount: '3' }).success).toBe(false);
    expect(photoBonusFormSchema.safeParse({ ...valid, days: '8' }).success).toBe(false);
    expect(photoBonusFormSchema.safeParse({ ...valid, days: '0' }).success).toBe(false);
    expect(photoBonusFormSchema.safeParse({ ...valid, reason: 'ok' }).success).toBe(false);
  });
});
