import { z } from 'zod';

import { slugSchema } from './location.js';
import { uuidSchema } from './primitives.js';

/** Como o cliente contrata o item (ADR 0024). */
export const itemActionSchema = z.enum(['book', 'quote', 'order']);
export type ItemAction = z.infer<typeof itemActionSchema>;

/** Onde o atendimento acontece; não se aplica a item de pedido (retirada). */
export const itemFulfillmentModeSchema = z.enum(['at_business', 'at_customer', 'online']);
export type ItemFulfillmentMode = z.infer<typeof itemFulfillmentModeSchema>;

/** Preço é referência pública, nunca cobrança (BR-PRICE-001). */
export const priceTypeSchema = z.enum(['fixed', 'from', 'range', 'on_request']);
export type PriceType = z.infer<typeof priceTypeSchema>;

export const referencePriceSchema = z.object({
  priceType: priceTypeSchema,
  /** Centavos de BRL; nulos quando o preço é sob consulta. */
  priceMinMinor: z.number().int().positive().max(100_000_000).nullable(),
  priceMaxMinor: z.number().int().positive().max(100_000_000).nullable(),
  priceNote: z.string().trim().min(1).max(120).nullable(),
});
export type ReferencePrice = z.infer<typeof referencePriceSchema>;

/** Nota pública de preço não carrega contato (DATABASE_SCHEMA §4.2). */
const CONTACT = /@|https?:|www\.|(?:\d[\s().-]*){8,}/i;

export function refineReferencePrice(value: ReferencePrice, ctx: z.RefinementCtx): void {
  const issue = (path: string, message: string) => {
    ctx.addIssue({ code: 'custom', path: [path], message });
  };
  const { priceType, priceMinMinor: min, priceMaxMinor: max } = value;
  if (priceType === 'on_request') {
    if (min !== null) issue('priceMinMinor', 'Preço sob consulta não tem valor.');
    if (max !== null) issue('priceMaxMinor', 'Preço sob consulta não tem valor.');
  } else {
    if (min === null) issue('priceMinMinor', 'Informe o valor.');
    if (priceType === 'range') {
      if (max === null) issue('priceMaxMinor', 'Informe o valor máximo.');
      else if (min !== null && max < min) {
        issue('priceMaxMinor', 'O máximo não pode ser menor que o mínimo.');
      }
    } else if (max !== null) {
      issue('priceMaxMinor', 'Valor máximo só existe na faixa de preço.');
    }
  }
  if (value.priceNote && CONTACT.test(value.priceNote)) {
    issue('priceNote', 'A observação não pode ter telefone, e-mail ou link.');
  }
}

export const itemInputSchema = referencePriceSchema
  .extend({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().min(1).max(600).nullable(),
    categorySlug: slugSchema,
    action: itemActionSchema,
    fulfillmentMode: itemFulfillmentModeSchema.nullable(),
    durationMinutes: z.number().int().min(5).max(1440).nullable(),
    status: z.enum(['draft', 'published']),
  })
  .superRefine((value, ctx) => {
    refineReferencePrice(value, ctx);
    if (value.action === 'book' && value.durationMinutes === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['durationMinutes'],
        message: 'Informe a duração do horário marcado.',
      });
    }
    if (value.action !== 'order' && value.fulfillmentMode === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['fulfillmentMode'],
        message: 'Informe onde o atendimento é feito.',
      });
    }
  });
export type ItemInput = z.infer<typeof itemInputSchema>;

export const managedItemSchema = referencePriceSchema.extend({
  id: uuidSchema,
  name: z.string(),
  description: z.string().nullable(),
  categorySlug: slugSchema,
  action: itemActionSchema,
  fulfillmentMode: itemFulfillmentModeSchema.nullable(),
  durationMinutes: z.number().int().nullable(),
  status: z.enum(['draft', 'published', 'archived']),
});
export type ManagedItem = z.infer<typeof managedItemSchema>;

/** Amostra de item publicado na busca. */
export const itemHighlightSchema = referencePriceSchema.extend({
  name: z.string(),
  action: itemActionSchema,
});
export type ItemHighlight = z.infer<typeof itemHighlightSchema>;
