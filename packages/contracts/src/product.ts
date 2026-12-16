import { z } from 'zod';

import { slugSchema } from './location.js';
import { uuidSchema } from './primitives.js';
import { referencePriceSchema, refineReferencePrice } from './service.js';

export const productKindSchema = z.enum(['product', 'preorder']);
export type ProductKind = z.infer<typeof productKindSchema>;

export const productFulfillmentModeSchema = z.enum(['pickup', 'delivery', 'both']);
export type ProductFulfillmentMode = z.infer<typeof productFulfillmentModeSchema>;

/** 30 dias: teto de antecedência e de preparo. */
const minutes = z.number().int().min(0).max(43_200);

export const productInputSchema = referencePriceSchema
  .extend({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().min(1).max(600).nullable(),
    categorySlug: slugSchema,
    productKind: productKindSchema,
    fulfillmentMode: productFulfillmentModeSchema,
    isAvailable: z.boolean(),
    preparationMinutes: minutes,
    minimumLeadTimeMinutes: minutes,
    status: z.enum(['draft', 'published']),
  })
  .superRefine((value, ctx) => {
    refineReferencePrice(value, ctx);
    if (value.productKind === 'preorder' && value.minimumLeadTimeMinutes === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['minimumLeadTimeMinutes'],
        message: 'Informe a antecedência da encomenda.',
      });
    }
  });
export type ProductInput = z.infer<typeof productInputSchema>;

export const managedProductSchema = referencePriceSchema.extend({
  id: uuidSchema,
  name: z.string(),
  description: z.string().nullable(),
  categorySlug: slugSchema,
  productKind: productKindSchema,
  fulfillmentMode: productFulfillmentModeSchema,
  isAvailable: z.boolean(),
  preparationMinutes: z.number().int(),
  minimumLeadTimeMinutes: z.number().int(),
  status: z.enum(['draft', 'published', 'archived']),
});
export type ManagedProduct = z.infer<typeof managedProductSchema>;

/** Amostra de produto publicado e disponível na busca. */
export const productHighlightSchema = referencePriceSchema.extend({ name: z.string() });
export type ProductHighlight = z.infer<typeof productHighlightSchema>;
