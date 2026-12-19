import { directPaymentMethodSchema, type ShopProduct } from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

export const NONE = 'none';
export const groupField = (groupId: string) => `group_${groupId}`;
export const optionField = (optionId: string) => `option_${optionId}`;

export type AddValues = Record<string, number | string | boolean>;

export function addInitialValues(product: ShopProduct): AddValues {
  const values: AddValues = { quantity: 1 };
  for (const group of product.optionGroups) {
    if (group.maxSelections === 1) {
      values[groupField(group.id)] = group.minSelections === 0 ? NONE : '';
    } else {
      for (const option of group.options) values[optionField(option.id)] = false;
    }
  }
  return values;
}

export function selectedOptions(product: ShopProduct, values: AddValues): string[] {
  return product.optionGroups.flatMap((group) => {
    if (group.maxSelections === 1) {
      const value = values[groupField(group.id)];
      return typeof value === 'string' && value && value !== NONE ? [value] : [];
    }
    return group.options
      .filter((option) => values[optionField(option.id)] === true)
      .map((option) => option.id);
  });
}

export function addSchema(product: ShopProduct): z.ZodType<AddValues, AddValues> {
  return z
    .record(z.string(), z.union([z.number(), z.string(), z.boolean()]))
    .superRefine((values, ctx) => {
      const quantity = values.quantity;
      if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1) {
        ctx.addIssue({ code: 'custom', path: ['quantity'], message: 'Informe a quantidade.' });
      } else if (quantity > 99) {
        ctx.addIssue({ code: 'custom', path: ['quantity'], message: 'Use até 99 unidades.' });
      }
      const picked = selectedOptions(product, values);
      for (const group of product.optionGroups) {
        const count = group.options.filter((option) => picked.includes(option.id)).length;
        const first =
          group.maxSelections === 1
            ? groupField(group.id)
            : optionField(group.options[0]?.id ?? '');
        if (count < group.minSelections || count > group.maxSelections) {
          ctx.addIssue({
            code: 'custom',
            path: [first],
            message:
              group.minSelections === group.maxSelections
                ? `Escolha ${String(group.minSelections)} em ${group.name}.`
                : `Em ${group.name}, escolha de ${String(group.minSelections)} a ${String(group.maxSelections)}.`,
          });
        }
      }
    });
}

export const messageFormSchema = z
  .object({
    fulfillment: z.enum(['pickup', 'delivery']),
    district: z.string().trim().max(80),
    notes: z.string().trim().max(300, 'Use até 300 caracteres.'),
  })
  .superRefine((values, ctx) => {
    if (values.fulfillment === 'delivery' && values.district.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['district'], message: 'Informe o bairro.' });
    }
  });
export type MessageFormValues = z.infer<typeof messageFormSchema>;

export const checkoutFormSchema = z.object({
  date: z
    .string()
    .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).')
    .refine((value) => !isPastDate(value), 'Escolha uma data de hoje em diante.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe o horário (HH:MM).'),
  paymentMethod: z
    .enum([...directPaymentMethodSchema.options, ''])
    .refine(Boolean, 'Escolha como vai pagar.'),
  notes: z.string().trim().max(300, 'Use até 300 caracteres.'),
});
export type CheckoutValues = z.infer<typeof checkoutFormSchema>;

export const reasonSchema = z.object({
  reason: z.string().trim().min(3, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
export const disputeSchema = z.object({
  reason: z.string().trim().min(10, 'Conte o que aconteceu.').max(500, 'Use até 500 caracteres.'),
});
