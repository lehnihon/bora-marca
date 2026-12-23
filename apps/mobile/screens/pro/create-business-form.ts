import type { CreateBusinessRequest } from '@bora-marca/contracts';
import { z } from 'zod';

import { toPhoneE164 } from '../../lib/forms/canonical';

/** Schema visual. O servidor revalida com `createBusinessRequestSchema`. */
export const createBusinessFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe o nome do negócio.')
    .max(120, 'Use no máximo 120 caracteres.'),
  neighborhood: z.string().min(1, 'Escolha o bairro.'),
  phone: z.string().regex(/^\d{10,11}$/, 'Informe DDD e número, com 10 ou 11 dígitos.'),
  categories: z
    .record(z.string(), z.boolean())
    .refine((value) => Object.values(value).some(Boolean), 'Escolha pelo menos um serviço.')
    .refine((value) => Object.values(value).filter(Boolean).length <= 10, 'Escolha até 10.'),
});

export type CreateBusinessFormValues = z.infer<typeof createBusinessFormSchema>;

export const createBusinessFields = ['name', 'neighborhood', 'phone', 'categories'] as const;
export const createBusinessPathMap = {
  neighborhoodSlug: 'neighborhood',
  phoneE164: 'phone',
  quoteCategorySlugs: 'categories',
} as const;

export function toCreateBusinessRequest(
  values: CreateBusinessFormValues,
  citySlug: string,
): CreateBusinessRequest {
  return {
    name: values.name.trim(),
    citySlug,
    neighborhoodSlug: values.neighborhood,
    phoneE164: toPhoneE164(values.phone) ?? '',
    quoteCategorySlugs: Object.entries(values.categories)
      .filter(([, selected]) => selected)
      .map(([slug]) => slug),
  };
}
