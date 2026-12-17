import { describe, expect, it } from 'vitest';

import { toMinorUnits } from '../lib/forms/canonical';
import { formatBrl, planPriceFormSchema } from '../screens/plans/plan-forms';

describe('formulário de preço dos planos', () => {
  it('aceita de R$ 1,00 a R$ 10.000,00 e converte para centavos', () => {
    expect(planPriceFormSchema.safeParse({ planCode: 'customer_pro', amount: 19.9 }).success).toBe(
      true,
    );
    expect(toMinorUnits(19.9)).toBe(1990);
    expect(planPriceFormSchema.safeParse({ planCode: 'customer_pro', amount: 0.5 }).success).toBe(
      false,
    );
    expect(
      planPriceFormSchema.safeParse({ planCode: 'customer_pro', amount: 10_001 }).success,
    ).toBe(false);
    expect(planPriceFormSchema.safeParse({ planCode: '', amount: 20 }).success).toBe(false);
  });

  it('mostra o valor em reais', () => {
    expect(formatBrl(1990).replace(/\s/g, ' ')).toBe('R$ 19,90');
  });
});
