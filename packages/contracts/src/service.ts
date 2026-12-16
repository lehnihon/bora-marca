import { z } from 'zod';

import { slugSchema } from './location.js';
import { uuidSchema } from './primitives.js';

export const serviceBookingModeSchema = z.enum(['scheduled', 'on_demand']);
export type ServiceBookingMode = z.infer<typeof serviceBookingModeSchema>;

export const serviceFulfillmentModeSchema = z.enum(['at_business', 'at_customer', 'online']);
export type ServiceFulfillmentMode = z.infer<typeof serviceFulfillmentModeSchema>;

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

/** Regras de formato do preço, comuns a serviços e produtos. */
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

export const serviceInputSchema = referencePriceSchema
  .extend({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().min(1).max(600).nullable(),
    categorySlug: slugSchema,
    bookingMode: serviceBookingModeSchema,
    fulfillmentMode: serviceFulfillmentModeSchema,
    durationMinutes: z.number().int().min(5).max(1440).nullable(),
    status: z.enum(['draft', 'published']),
  })
  .superRefine((value, ctx) => {
    refineReferencePrice(value, ctx);
    if (value.bookingMode === 'scheduled' && value.durationMinutes === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['durationMinutes'],
        message: 'Informe a duração do serviço agendado.',
      });
    }
  });
export type ServiceInput = z.infer<typeof serviceInputSchema>;

export const managedServiceSchema = referencePriceSchema.extend({
  id: uuidSchema,
  name: z.string(),
  description: z.string().nullable(),
  categorySlug: slugSchema,
  bookingMode: serviceBookingModeSchema,
  fulfillmentMode: serviceFulfillmentModeSchema,
  durationMinutes: z.number().int().nullable(),
  status: z.enum(['draft', 'published', 'archived']),
});
export type ManagedService = z.infer<typeof managedServiceSchema>;

/** Amostra de serviço publicada na busca. */
export const serviceHighlightSchema = referencePriceSchema.extend({ name: z.string() });
export type ServiceHighlight = z.infer<typeof serviceHighlightSchema>;
