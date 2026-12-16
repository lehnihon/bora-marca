import { priceTypeSchema, type ReferencePrice } from '@bora-marca/contracts';
import { z } from 'zod';

import { toMinorUnits } from '../../lib/forms/canonical';

/** A máscara guarda número; campo nunca preenchido fica como texto vazio. */
export const numeric = z.union([z.number(), z.string()]);
export const toNumber = (value: number | string) => Number(value) || 0;

export const priceShape = {
  priceType: priceTypeSchema,
  priceMin: numeric,
  priceMax: numeric,
  priceNote: z.string().trim().max(120, 'Use no máximo 120 caracteres.'),
};
type PriceFormValues = z.infer<z.ZodObject<typeof priceShape>>;

export const priceFormFields = ['priceType', 'priceMin', 'priceMax', 'priceNote'] as const;
export const pricePathMap = { priceMinMinor: 'priceMin', priceMaxMinor: 'priceMax' } as const;

export function refinePrice(value: PriceFormValues, ctx: z.RefinementCtx): void {
  const issue = (path: string, message: string) => {
    ctx.addIssue({ code: 'custom', path: [path], message });
  };
  const min = toNumber(value.priceMin);
  if (value.priceType !== 'on_request' && min <= 0) issue('priceMin', 'Informe o valor.');
  if (value.priceType === 'range' && toNumber(value.priceMax) < min) {
    issue('priceMax', 'O máximo não pode ser menor que o mínimo.');
  }
}

export function toPriceFormValues(price: ReferencePrice | null): PriceFormValues {
  const reais = (minor: number | null | undefined) => (minor ? minor / 100 : '');
  return {
    priceType: price?.priceType ?? 'on_request',
    priceMin: reais(price?.priceMinMinor),
    priceMax: reais(price?.priceMaxMinor),
    priceNote: price?.priceNote ?? '',
  };
}

/** Valores escondidos pelo tipo de preço não são enviados. */
export function toPriceInput(values: PriceFormValues): ReferencePrice {
  const priced = values.priceType !== 'on_request';
  return {
    priceType: values.priceType,
    priceMinMinor: priced ? toMinorUnits(toNumber(values.priceMin)) : null,
    priceMaxMinor: values.priceType === 'range' ? toMinorUnits(toNumber(values.priceMax)) : null,
    priceNote: values.priceNote.trim() || null,
  };
}
