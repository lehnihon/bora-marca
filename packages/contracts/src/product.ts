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

/** Uma escolha dentro do grupo; o acréscimo é em centavos, na moeda do produto. */
export const productOptionSchema = z.object({
  name: z.string().trim().min(1).max(80),
  additionalPriceMinor: z.number().int().min(0).max(100_000_000),
  isAvailable: z.boolean(),
});
export type ProductOption = z.infer<typeof productOptionSchema>;

/** Variação simples (FR-CATALOG-004): “tamanho”, “sabor”. Grupo obrigatório tem `minSelections > 0`. */
export const productOptionGroupSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    minSelections: z.number().int().min(0).max(10),
    maxSelections: z.number().int().min(1).max(10),
    options: z.array(productOptionSchema).min(1).max(10),
  })
  .superRefine((group, ctx) => {
    const issue = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message });
    };
    if (group.minSelections > group.maxSelections) {
      issue('maxSelections', 'O máximo não pode ser menor que o mínimo.');
    }
    if (group.maxSelections > group.options.length) {
      issue('maxSelections', 'Não há opções suficientes para esse máximo.');
    }
    if (group.options.filter((option) => option.isAvailable).length < group.minSelections) {
      issue('options', 'Deixe disponíveis pelo menos as opções obrigatórias.');
    }
  });
export type ProductOptionGroup = z.infer<typeof productOptionGroupSchema>;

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
    optionGroups: z.array(productOptionGroupSchema).max(5).default([]),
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
  optionGroups: z.array(productOptionGroupSchema),
});
export type ManagedProduct = z.infer<typeof managedProductSchema>;

/** Amostra de produto publicado e disponível na busca. */
export const productHighlightSchema = referencePriceSchema.extend({ name: z.string() });
export type ProductHighlight = z.infer<typeof productHighlightSchema>;
