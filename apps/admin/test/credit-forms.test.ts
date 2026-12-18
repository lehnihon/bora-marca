import { creditAdjustmentSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { creditFormSchema, toCreditAdjustment } from '../screens/credits/credit-forms';

const base = { userEmail: ' ana@example.com ', quantity: '2', reason: 'Erro da plataforma' };

describe('ajuste de créditos', () => {
  it('compensar vira número e e-mail sem espaços; revogar não leva quantidade', () => {
    const grant = toCreditAdjustment(creditFormSchema.parse({ ...base, operation: 'grant' }));
    expect(grant).toEqual({
      operation: 'grant',
      userEmail: 'ana@example.com',
      quantity: 2,
      reason: 'Erro da plataforma',
    });
    const revoke = toCreditAdjustment(creditFormSchema.parse({ ...base, operation: 'revoke' }));
    expect(revoke).not.toHaveProperty('quantity');
    expect(creditAdjustmentSchema.safeParse(grant).success).toBe(true);
    expect(creditAdjustmentSchema.safeParse(revoke).success).toBe(true);
  });

  it('recusa mais de 5 créditos e motivo curto', () => {
    expect(creditFormSchema.safeParse({ ...base, operation: 'grant', quantity: '6' }).success).toBe(
      false,
    );
    expect(creditFormSchema.safeParse({ ...base, operation: 'grant', reason: 'ok' }).success).toBe(
      false,
    );
  });
});
