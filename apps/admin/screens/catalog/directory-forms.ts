import { createCategorySchema, createCitySchema } from '@bora-marca/contracts';
import { z } from 'zod';

export const cityFormSchema = createCitySchema;
export type CityFormValues = z.input<typeof cityFormSchema>;

/** `parentId` vazio é categoria principal. */
export const categoryFormSchema = z.object({
  kind: z.enum(['business', 'service', 'product', '']).refine(Boolean, 'Escolha o tipo.'),
  name: createCategorySchema.shape.name,
  slug: createCategorySchema.shape.slug,
  parentId: z.string(),
});
export type CategoryFormValues = z.input<typeof categoryFormSchema>;

export const toCategory = (values: CategoryFormValues) => {
  const parsed = categoryFormSchema.parse(values);
  return createCategorySchema.parse({ ...parsed, parentId: parsed.parentId || null });
};
