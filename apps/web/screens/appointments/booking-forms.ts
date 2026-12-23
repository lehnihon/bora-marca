import { directPaymentMethodSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { toIsoDate } from '../../lib/forms/canonical';

const validDate = z
  .string()
  .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).');

export const searchFormSchema = z.object({
  itemId: z.string().min(1, 'Escolha o serviço.'),
  staffId: z.string(),
  date: z.iso.date('Escolha o dia.'),
});
export type SearchFormValues = z.infer<typeof searchFormSchema>;

export const confirmFormSchema = z.object({
  startsAt: z.string().min(1, 'Escolha um horário.'),
  paymentMethod: z
    .enum([...directPaymentMethodSchema.options, ''])
    .refine(Boolean, 'Escolha como vai pagar.'),
  notes: z.string().max(300, 'Use até 300 caracteres.'),
});
export type ConfirmFormValues = z.infer<typeof confirmFormSchema>;

/** Um só formulário atravessa as etapas; o envio acontece na última. */
export const bookingFormSchema = z.object({
  ...searchFormSchema.shape,
  ...confirmFormSchema.shape,
});
export type BookingFormValues = z.infer<typeof bookingFormSchema>;

export const reasonFormSchema = z.object({
  reason: z.string().trim().min(3, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
export const disputeFormSchema = z.object({
  reason: z.string().trim().min(10, 'Conte o que aconteceu.').max(500, 'Use até 500 caracteres.'),
});
export const rescheduleFormSchema = z.object({
  date: validDate,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe a hora (HH:MM).'),
});
export const reassignFormSchema = z.object({ staffId: z.string().min(1, 'Escolha quem vai.') });

export const toLocalStart = (date: string, time: string) => `${toIsoDate(date) ?? ''}T${time}`;
