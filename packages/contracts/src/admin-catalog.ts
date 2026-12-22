import { z } from 'zod';

import { uuidSchema } from './primitives.js';

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Use ao menos 2 caracteres.')
  .max(80, 'Use até 80 caracteres.');
const slug = z
  .string()
  .trim()
  .max(80, 'Use até 80 caracteres.')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letras minúsculas sem acento, números e hífens.');

export const categoryKindSchema = z.enum(['business', 'service', 'product']);
export type CategoryKind = z.infer<typeof categoryKindSchema>;

export const adminCitySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: z.string(),
  stateCode: z.string(),
  active: z.boolean(),
});
export type AdminCity = z.infer<typeof adminCitySchema>;

export const adminCategorySchema = z.object({
  id: uuidSchema,
  kind: categoryKindSchema,
  name: z.string(),
  slug: z.string(),
  parentId: uuidSchema.nullable(),
  active: z.boolean(),
});
export type AdminCategory = z.infer<typeof adminCategorySchema>;

export const adminDirectorySchema = z.object({
  cities: z.array(adminCitySchema),
  categories: z.array(adminCategorySchema),
});
export type AdminDirectory = z.infer<typeof adminDirectorySchema>;

export const createCitySchema = z.strictObject({
  name: nameSchema,
  slug,
  stateCode: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, 'Use a sigla do estado, como SP.'),
});
export type CreateCity = z.infer<typeof createCitySchema>;

export const createCategorySchema = z.strictObject({
  kind: categoryKindSchema,
  name: nameSchema,
  slug,
  parentId: uuidSchema.nullable(),
});
export type CreateCategory = z.infer<typeof createCategorySchema>;

/** Nome e situação; o slug não muda, para não quebrar endereços já publicados. */
export const updateDirectoryEntrySchema = z.strictObject({
  name: nameSchema,
  active: z.boolean(),
});
export type UpdateDirectoryEntry = z.infer<typeof updateDirectoryEntrySchema>;
