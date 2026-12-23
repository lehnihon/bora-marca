import { itemInputSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { formatPrice } from '../lib/price';
import { itemFormSchema, toItemFormValues, toItemInput } from '../screens/business/item-form';

const base = { ...toItemFormValues(null), name: 'Troca de disjuntor', categorySlug: 'eletrica' };

describe('formulário de item', () => {
  it('converte reais em centavos e ignora campos escondidos', () => {
    const input = toItemInput({ ...base, priceType: 'fixed', priceMin: 45.9, priceMax: 99 });
    expect([input.priceMinMinor, input.priceMaxMinor]).toEqual([4590, null]);
    expect(itemInputSchema.safeParse(input).success).toBe(true);
  });

  it('sob consulta não envia valor', () => {
    const input = toItemInput({ ...base, priceMin: 10 });
    expect(input.priceMinMinor).toBeNull();
    expect(itemInputSchema.safeParse(input).success).toBe(true);
  });

  it('exige valor quando há preço e duração quando marca horário', () => {
    expect(itemFormSchema.safeParse({ ...base, priceType: 'from' }).success).toBe(false);
    expect(itemFormSchema.safeParse({ ...base, action: 'book' }).success).toBe(false);
    expect(itemFormSchema.safeParse(base).success).toBe(true);
  });

  it('pedido não envia local nem duração', () => {
    const input = toItemInput({ ...base, action: 'order', durationMinutes: 30 });
    expect([input.fulfillmentMode, input.durationMinutes]).toEqual([null, null]);
    expect(itemInputSchema.safeParse(input).success).toBe(true);
  });

  it('nunca mostra preço ausente como zero', () => {
    const price = { priceMinMinor: null, priceMaxMinor: null, priceNote: null };
    expect(formatPrice({ ...price, priceType: 'on_request' })).toBe('sob consulta');
  });
});
