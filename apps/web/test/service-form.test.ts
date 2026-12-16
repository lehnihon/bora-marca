import { serviceInputSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { formatPrice } from '../lib/price';
import {
  serviceFormSchema,
  toServiceFormValues,
  toServiceInput,
} from '../screens/business/service-form';

const base = {
  ...toServiceFormValues(null),
  name: 'Troca de disjuntor',
  categorySlug: 'eletrica',
};

describe('formulário de serviço', () => {
  it('converte reais em centavos e ignora campos escondidos', () => {
    const input = toServiceInput({ ...base, priceType: 'fixed', priceMin: 45.9, priceMax: 99 });
    expect([input.priceMinMinor, input.priceMaxMinor]).toEqual([4590, null]);
    expect(serviceInputSchema.safeParse(input).success).toBe(true);
  });

  it('sob consulta não envia valor', () => {
    const input = toServiceInput({ ...base, priceMin: 10 });
    expect(input.priceMinMinor).toBeNull();
    expect(serviceInputSchema.safeParse(input).success).toBe(true);
  });

  it('exige valor quando há preço e duração quando é agendado', () => {
    expect(serviceFormSchema.safeParse({ ...base, priceType: 'from' }).success).toBe(false);
    expect(serviceFormSchema.safeParse({ ...base, bookingMode: 'scheduled' }).success).toBe(false);
    expect(serviceFormSchema.safeParse(base).success).toBe(true);
  });

  it('nunca mostra preço ausente como zero', () => {
    const price = { priceMinMinor: null, priceMaxMinor: null, priceNote: null };
    expect(formatPrice({ ...price, priceType: 'on_request' })).toBe('sob consulta');
  });
});
