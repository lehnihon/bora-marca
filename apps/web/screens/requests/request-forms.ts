import {
  createOpenRequestSchema,
  type CreateOpenRequest,
  type CreateQuote,
  type CreateServiceRequest,
  directPaymentMethodSchema,
  requestContextSchema,
  requestUrgencySchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { toIsoDate, toMinorUnits } from '../../lib/forms/canonical';

export const NO_SERVICE = 'none';

const optionalDate = z
  .string()
  .refine((value) => !value || toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).');
const requiredDate = z
  .string()
  .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).');

export const requestFormSchema = z
  .object({
    categorySlug: z.string().min(1, 'Escolha o tipo de serviço.'),
    serviceId: z.string(),
    description: z
      .string()
      .trim()
      .min(10, 'Descreva o que precisa em pelo menos 10 letras.')
      .max(1000, 'Use até 1000 caracteres.'),
    urgency: requestUrgencySchema,
    context: requestContextSchema,
    addressLine: z.string().trim().max(160),
    district: z.string().trim().max(80),
    destinationLine: z.string().trim().max(160),
    destinationDistrict: z.string().trim().max(80),
    preferredDate: optionalDate,
  })
  .superRefine((values, ctx) => {
    const need = (path: keyof typeof values, minimum: number, message: string) => {
      if (values[path].trim().length < minimum) {
        ctx.addIssue({ code: 'custom', path: [path], message });
      }
    };
    if (values.context !== 'general') {
      need('addressLine', 5, 'Informe rua e número.');
      need('district', 2, 'Informe o bairro.');
    }
    if (values.context === 'ride_like') {
      need('destinationLine', 5, 'Informe rua e número do destino.');
      need('destinationDistrict', 2, 'Informe o bairro do destino.');
    }
  });
export type RequestFormValues = z.infer<typeof requestFormSchema>;

export const toCreateRequest = (
  businessSlug: string,
  values: RequestFormValues,
): CreateServiceRequest => ({
  businessSlug,
  categorySlug: values.categorySlug,
  serviceId: values.serviceId === NO_SERVICE ? null : values.serviceId,
  description: values.description.trim(),
  urgency: values.urgency,
  context: values.context,
  address:
    values.context === 'general'
      ? null
      : { line: values.addressLine.trim(), district: values.district.trim() },
  destination:
    values.context === 'ride_like'
      ? { line: values.destinationLine.trim(), district: values.destinationDistrict.trim() }
      : null,
  preferredDate: values.preferredDate ? toIsoDate(values.preferredDate) : null,
});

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
  validUntil: requiredDate,
});
export type QuoteFormValues = z.infer<typeof quoteFormSchema>;

export const toCreateQuote = (values: QuoteFormValues): CreateQuote => ({
  amountMinor: toMinorUnits(values.amount),
  description: values.description.trim(),
  conditions: values.conditions.trim() || null,
  travelTerms: values.travelTerms.trim() || null,
  durationMinutes: null,
  proposedStartsAt: null,
  validUntil: toIsoDate(values.validUntil) ?? '',
});

export const acceptFormSchema = z.object({
  paymentMethod: z
    .enum([...directPaymentMethodSchema.options, ''])
    .refine(Boolean, 'Escolha como vai pagar.'),
});
export type AcceptFormValues = z.infer<typeof acceptFormSchema>;

export const reasonSchema = z.object({
  reason: z.string().trim().min(3, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
export const disputeSchema = z.object({
  reason: z.string().trim().min(10, 'Conte o que aconteceu.').max(500, 'Use até 500 caracteres.'),
});

export const openRequestFormSchema = z
  .object({
    categorySlug: z.string().min(1, 'Escolha o tipo de serviço.'),
    neighborhoodSlug: z.string().min(1, 'Escolha o bairro.'),
    description: z
      .string()
      .trim()
      .min(10, 'Descreva o que precisa em pelo menos 10 letras.')
      .max(1000, 'Use até 1000 caracteres.')
      .refine(
        (text) => createOpenRequestSchema.shape.description.safeParse(text).success,
        'Não inclua telefone nem e-mail.',
      ),
    urgency: requestUrgencySchema,
    context: z.enum(['general', 'home_service']),
    addressLine: z.string().trim().max(160),
    preferredDate: optionalDate,
  })
  .superRefine((values, ctx) => {
    if (values.context === 'home_service' && values.addressLine.trim().length < 5) {
      ctx.addIssue({ code: 'custom', path: ['addressLine'], message: 'Informe rua e número.' });
    }
  });
export type OpenRequestFormValues = z.infer<typeof openRequestFormSchema>;

export const toOpenRequest = (
  citySlug: string,
  values: OpenRequestFormValues,
): CreateOpenRequest => ({
  citySlug,
  categorySlug: values.categorySlug,
  neighborhoodSlug: values.neighborhoodSlug,
  description: values.description.trim(),
  urgency: values.urgency,
  context: values.context,
  addressLine: values.context === 'home_service' ? values.addressLine.trim() : null,
  preferredDate: values.preferredDate ? toIsoDate(values.preferredDate) : null,
});
