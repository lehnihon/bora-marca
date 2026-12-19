import {
  type ManagedProduct,
  productFulfillmentModeSchema,
  type ProductInput,
  productKindSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import {
  optionGroupsShape,
  refineOptionGroups,
  toOptionGroupsInput,
  toOptionGroupsValues,
} from './option-groups-form';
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

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Informe o nome do produto.')
      .max(120, 'Use no máximo 120 caracteres.'),
    description: z.string().trim().max(600, 'Use no máximo 600 caracteres.'),
    categorySlug: z.string().min(1, 'Escolha a categoria.'),
    productKind: productKindSchema,
    fulfillmentMode: productFulfillmentModeSchema,
    ...priceShape,
    leadTimeHours: numeric,
    preparationMinutes: numeric,
    available: z.boolean(),
    published: z.boolean(),
    optionGroups: optionGroupsShape,
  })
  .superRefine((value, ctx) => {
    refinePrice(value, ctx);
    refineOptionGroups(value.optionGroups, ctx);
    const issue = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message });
    };
    const hours = toNumber(value.leadTimeHours);
    if (value.productKind === 'preorder' && hours === 0) {
      issue('leadTimeHours', 'Informe a antecedência da encomenda.');
    } else if (hours > 720) {
      issue('leadTimeHours', 'Use no máximo 720 horas.');
    }
    if (toNumber(value.preparationMinutes) > 43_200) {
      issue('preparationMinutes', 'Use no máximo 43200 minutos.');
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const productFormFields = [
  'name',
  'description',
  'categorySlug',
  'productKind',
  'fulfillmentMode',
  ...priceFormFields,
  'leadTimeHours',
  'preparationMinutes',
  'available',
  'published',
] as const;
export const productPathMap = {
  ...pricePathMap,
  minimumLeadTimeMinutes: 'leadTimeHours',
  isAvailable: 'available',
  status: 'published',
} as const;

export function toProductFormValues(product: ManagedProduct | null): ProductFormValues {
  return {
    name: product?.name ?? '',
    description: product?.description ?? '',
    categorySlug: product?.categorySlug ?? '',
    productKind: product?.productKind ?? 'product',
    fulfillmentMode: product?.fulfillmentMode ?? 'pickup',
    ...toPriceFormValues(product),
    leadTimeHours: product?.minimumLeadTimeMinutes
      ? Math.ceil(product.minimumLeadTimeMinutes / 60)
      : '',
    preparationMinutes: product?.preparationMinutes || '',
    available: product?.isAvailable ?? true,
    published: product ? product.status === 'published' : true,
    optionGroups: toOptionGroupsValues(product?.optionGroups ?? []),
  };
}

export function toProductInput(values: ProductFormValues): ProductInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    categorySlug: values.categorySlug,
    productKind: values.productKind,
    fulfillmentMode: values.fulfillmentMode,
    ...toPriceInput(values),
    minimumLeadTimeMinutes: toNumber(values.leadTimeHours) * 60,
    preparationMinutes: toNumber(values.preparationMinutes),
    isAvailable: values.available,
    status: values.published ? 'published' : 'draft',
    optionGroups: toOptionGroupsInput(values.optionGroups),
  };
}
