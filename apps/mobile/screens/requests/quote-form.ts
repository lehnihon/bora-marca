import { type CreateQuote } from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate, toMinorUnits } from '../../lib/forms/canonical';

export const quoteFormSchema = z.object({
  amount: z
    .number({ error: 'Informe o valor.' })
    .min(0, 'Informe o valor.')
    .max(1_000_000, 'Valor muito alto.'),
  description: z
    .string()
    .trim()
    .min(10, 'Descreva o que está incluído.')
    .max(1000, 'Use até 1000 caracteres.'),
  conditions: z.string().trim().max(600),
  travelTerms: z.string().trim().max(300),
  validUntil: z
    .string()
    .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).')
    .refine((value) => !isPastDate(value), 'Escolha uma data de hoje em diante.'),
});
export type QuoteFormValues = z.infer<typeof quoteFormSchema>;

/** DTO canônico: centavos inteiros e data em ISO, nunca o texto mascarado. */
export const toCreateQuote = (values: QuoteFormValues): CreateQuote => ({
  amountMinor: toMinorUnits(values.amount),
  description: values.description.trim(),
  conditions: values.conditions.trim() || null,
  travelTerms: values.travelTerms.trim() || null,
  durationMinutes: null,
  proposedStartsAt: null,
  validUntil: toIsoDate(values.validUntil) ?? '',
});
