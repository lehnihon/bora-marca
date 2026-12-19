import {
  type CreateServiceRequest,
  requestContextSchema,
  requestUrgencySchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

/** Pedido a um negócio específico: mesmas regras e mesmo DTO da web. */
export const NO_SERVICE = 'none';

const optionalDate = z
  .string()
  .refine((value) => !value || toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).')
  .refine((value) => !value || !isPastDate(value), 'Escolha uma data de hoje em diante.');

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
