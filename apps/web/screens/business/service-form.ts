import {
  type ManagedService,
  serviceBookingModeSchema,
  serviceFulfillmentModeSchema,
  type ServiceInput,
} from '@bora-marca/contracts';
import { z } from 'zod';

import {
  numeric,
  priceFormFields,
  pricePathMap,
  priceShape,
  refinePrice,
  toNumber,
  toPriceFormValues,
  toPriceInput,
} from './price-form';

export const serviceFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Informe o nome do serviço.')
      .max(120, 'Use no máximo 120 caracteres.'),
    description: z.string().trim().max(600, 'Use no máximo 600 caracteres.'),
    categorySlug: z.string().min(1, 'Escolha a categoria.'),
    bookingMode: serviceBookingModeSchema,
    fulfillmentMode: serviceFulfillmentModeSchema,
    ...priceShape,
    durationMinutes: numeric,
    published: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const issue = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message });
    };
    refinePrice(value, ctx);
    const duration = toNumber(value.durationMinutes);
    if (value.bookingMode === 'scheduled' && duration === 0) {
      issue('durationMinutes', 'Informe a duração do serviço agendado.');
    } else if (duration !== 0 && (duration < 5 || duration > 1440)) {
      issue('durationMinutes', 'Use de 5 a 1440 minutos.');
    }
  });

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

export const serviceFormFields = [
  'name',
  'description',
  'categorySlug',
  'bookingMode',
  'fulfillmentMode',
  ...priceFormFields,
  'durationMinutes',
  'published',
] as const;
export const servicePathMap = {
  ...pricePathMap,
  status: 'published',
} as const;

export function toServiceFormValues(service: ManagedService | null): ServiceFormValues {
  return {
    name: service?.name ?? '',
    description: service?.description ?? '',
    categorySlug: service?.categorySlug ?? '',
    bookingMode: service?.bookingMode ?? 'on_demand',
    fulfillmentMode: service?.fulfillmentMode ?? 'at_customer',
    ...toPriceFormValues(service),
    durationMinutes: service?.durationMinutes ?? '',
    published: service ? service.status === 'published' : true,
  };
}

export function toServiceInput(values: ServiceFormValues): ServiceInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    categorySlug: values.categorySlug,
    bookingMode: values.bookingMode,
    fulfillmentMode: values.fulfillmentMode,
    ...toPriceInput(values),
    durationMinutes: toNumber(values.durationMinutes) || null,
    status: values.published ? 'published' : 'draft',
  };
}
