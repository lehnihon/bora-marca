import {
  itemActionSchema,
  itemFulfillmentModeSchema,
  type ItemInput,
  type ManagedItem,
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

export const itemFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Informe o nome do item.')
      .max(120, 'Use no máximo 120 caracteres.'),
    description: z.string().trim().max(600, 'Use no máximo 600 caracteres.'),
    categorySlug: z.string().min(1, 'Escolha a categoria.'),
    action: itemActionSchema,
    fulfillmentMode: itemFulfillmentModeSchema,
    ...priceShape,
    durationMinutes: numeric,
    published: z.boolean(),
  })
  .superRefine((value, ctx) => {
    refinePrice(value, ctx);
    if (value.action !== 'book') return;
    const duration = toNumber(value.durationMinutes);
    const issue = (message: string) => {
      ctx.addIssue({ code: 'custom', path: ['durationMinutes'], message });
    };
    if (duration === 0) issue('Informe a duração do horário marcado.');
    else if (duration < 5 || duration > 1440) issue('Use de 5 a 1440 minutos.');
  });

export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const itemFormFields = [
  'name',
  'description',
  'categorySlug',
  'action',
  'fulfillmentMode',
  ...priceFormFields,
  'durationMinutes',
  'published',
] as const;
export const itemPathMap = { ...pricePathMap, status: 'published' } as const;

export function toItemFormValues(item: ManagedItem | null): ItemFormValues {
  return {
    name: item?.name ?? '',
    description: item?.description ?? '',
    categorySlug: item?.categorySlug ?? '',
    action: item?.action ?? 'quote',
    fulfillmentMode: item?.fulfillmentMode ?? 'at_customer',
    ...toPriceFormValues(item),
    durationMinutes: item?.durationMinutes ?? '',
    published: item ? item.status === 'published' : true,
  };
}

/** Campos escondidos pela ação escolhida não são enviados. */
export function toItemInput(values: ItemFormValues): ItemInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    categorySlug: values.categorySlug,
    action: values.action,
    fulfillmentMode: values.action === 'order' ? null : values.fulfillmentMode,
    ...toPriceInput(values),
    durationMinutes: values.action === 'book' ? toNumber(values.durationMinutes) || null : null,
    status: values.published ? 'published' : 'draft',
  };
}
