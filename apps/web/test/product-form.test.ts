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

  it('traduz a variação em mínimo, máximo e acréscimo em centavos', () => {
    const group = {
      name: 'Comprimento',
      required: true,
      multiple: false,
      options: [
        { name: '3 metros', additionalPrice: '' as const, available: true },
        { name: '5 metros', additionalPrice: 12, available: true },
      ],
    };
    const input = toProductInput({ ...base, optionGroups: [group] });
    expect(input.optionGroups[0]).toMatchObject({ minSelections: 1, maxSelections: 1 });
    expect(input.optionGroups[0]?.options.map((item) => item.additionalPriceMinor)).toEqual([
      0, 1200,
    ]);
    expect(productInputSchema.safeParse(input).success).toBe(true);

    const unnamed = productFormSchema.safeParse({
      ...base,
      optionGroups: [{ ...group, name: '', options: [{ ...group.options[0], name: '' }] }],
    });
    expect(unnamed.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'optionGroups.0.name',
      'optionGroups.0.options.0.name',
    ]);
  });
});
