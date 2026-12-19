import {
  type CreateOpenRequest,
  createOpenRequestSchema,
  type RequestUrgency,
  requestUrgencySchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

export const URGENCY: Record<RequestUrgency, string> = {
  flexible: 'Sem pressa',
  standard: 'Nos próximos dias',
  urgent: 'Urgente',
};

const optionalDate = z
  .string()
  .refine((value) => !value || toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).')
  .refine((value) => !value || !isPastDate(value), 'Escolha uma data de hoje em diante.');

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

export const initialOpenRequest: OpenRequestFormValues = {
  categorySlug: '',
  neighborhoodSlug: '',
  description: '',
  urgency: 'standard',
  context: 'general',
  addressLine: '',
  preferredDate: '',
};

/** DTO canônico: data em ISO e endereço só no atendimento em casa. */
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
