import { directPaymentMethodSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

export const addSchema = z.object({
  quantity: z
    .union([z.number(), z.literal('')])
    .refine((value) => Number.isInteger(value) && Number(value) >= 1, 'Informe a quantidade.')
    .refine((value) => Number(value) <= 99, 'Use até 99 unidades.'),
});
export type AddValues = z.infer<typeof addSchema>;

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
