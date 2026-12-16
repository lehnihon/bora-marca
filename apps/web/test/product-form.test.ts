import { productInputSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import {
  productFormSchema,
  toProductFormValues,
  toProductInput,
} from '../screens/business/product-form';

const base = {
  ...toProductFormValues(null),
  name: 'Extensão sob medida',
  categorySlug: 'materiais-eletricos',
};

describe('formulário de produto', () => {
  it('converte reais em centavos e horas em minutos', () => {
    const input = toProductInput({
      ...base,
      productKind: 'preorder',
      priceType: 'fixed',
      priceMin: 35.5,
      leadTimeHours: 48,
    });
    expect([input.priceMinMinor, input.minimumLeadTimeMinutes]).toEqual([3550, 2880]);
    expect(productInputSchema.safeParse(input).success).toBe(true);
  });

  it('encomenda exige antecedência', () => {
    const result = productFormSchema.safeParse({ ...base, productKind: 'preorder' });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(['leadTimeHours']);
    expect(productFormSchema.safeParse(base).success).toBe(true);
  });
});
