import type { ManagedBusiness, UpdateBusinessRequest } from '@bora-marca/contracts';
import { z } from 'zod';

import { fromPhoneE164, toPhoneE164 } from '../../lib/forms/canonical';

/** Schema visual. O servidor revalida com `updateBusinessRequestSchema`. */
export const businessFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe o nome do negócio.')
    .max(120, 'Use no máximo 120 caracteres.'),
  description: z.string().trim().max(600, 'Use no máximo 600 caracteres.'),
  phone: z.string().regex(/^(?:\d{10,11})?$/, 'Informe DDD e número, com 10 ou 11 dígitos.'),
  categories: z
    .record(z.string(), z.boolean())
    .refine((value) => Object.values(value).some(Boolean), 'Escolha pelo menos um serviço.')
    .refine((value) => Object.values(value).filter(Boolean).length <= 10, 'Escolha até 10.'),
});

export type BusinessFormValues = z.infer<typeof businessFormSchema>;

export const businessFormFields = ['name', 'description', 'phone', 'categories'] as const;
export const businessPathMap = { phoneE164: 'phone', quoteCategorySlugs: 'categories' } as const;

export function toBusinessFormValues(
  business: ManagedBusiness,
  categorySlugs: readonly string[],
): BusinessFormValues {
  return {
    name: business.name,
    description: business.description ?? '',
    phone: fromPhoneE164(business.phoneE164),
    categories: Object.fromEntries(
      categorySlugs.map((slug) => [slug, business.quoteCategorySlugs.includes(slug)]),
    ),
  };
}

export function toUpdateBusinessRequest(
  values: BusinessFormValues,
  version: number,
): UpdateBusinessRequest {
  return {
    version,
    name: values.name.trim(),
    description: values.description.trim() || null,
    phoneE164: toPhoneE164(values.phone),
    quoteCategorySlugs: Object.entries(values.categories)
      .filter(([, selected]) => selected)
      .map(([slug]) => slug),
  };
}
