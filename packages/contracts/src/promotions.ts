import { z } from 'zod';

import { slugSchema } from './location.js';
import { instantSchema, uuidSchema } from './primitives.js';

export const PROMOTION_ACTIVE_LIMIT = 5;
export const PROMOTION_DEFAULT_DAYS = 7;
export const PROMOTION_MAX_DAYS = 30;

/** Links, e-mail, telefone e cupom não entram: o contato segue pelos canais do perfil (FR-PROMOTION-002). */
const FORBIDDEN = /https?:|www\.|[\w.+-]+@[\w-]+\.\w|(?:\d[\s().-]?){8,}|\bcupo(?:m|ns)\b/i;
const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !FORBIDDEN.test(value), {
      error: 'Não inclua link, e-mail, telefone nem cupom.',
    });

export const promotionTitleSchema = text(3, 80);
export const promotionDescriptionSchema = text(10, 600);
export const promotionTermsSchema = text(3, 300);

const base = {
  title: promotionTitleSchema,
  description: promotionDescriptionSchema,
  offerTerms: promotionTermsSchema.nullable(),
  durationDays: z.int().min(1).max(PROMOTION_MAX_DAYS),
};

export const createPromotionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('item'), itemId: uuidSchema, ...base }),
  z.object({ kind: z.literal('custom'), categorySlug: slugSchema, ...base }),
]);
export type CreatePromotion = z.infer<typeof createPromotionSchema>;

export const promotionStatusSchema = z.enum(['active', 'paused', 'ended', 'expired', 'removed']);
export type PromotionStatus = z.infer<typeof promotionStatusSchema>;

export const promotionSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  description: z.string(),
  offerTerms: z.string().nullable(),
  categoryName: z.string(),
  status: promotionStatusSchema,
  startsAt: instantSchema,
  endsAt: instantSchema,
  removalReason: z.string().nullable(),
  /** Pausa feita pela moderação não é retomada pelo negócio. */
  canResume: z.boolean(),
});
export type Promotion = z.infer<typeof promotionSchema>;

export const promotionTransitionSchema = z.object({ action: z.enum(['pause', 'resume', 'end']) });
export type PromotionTransition = z.infer<typeof promotionTransitionSchema>;

/** O que um visitante vê: nada além da oferta, do nome, da categoria e da cidade. */
export const publicPromotionSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  description: z.string(),
  offerTerms: z.string().nullable(),
  businessName: z.string(),
  businessSlug: z.string(),
  categoryName: z.string(),
  cityName: z.string(),
  logoUrl: z.string().nullable(),
  /** Destaque do cartão: foto do item, capa ou logo do negócio; `null` sem imagem. */
  imageUrl: z.string().nullable(),
  endsAt: instantSchema,
});
export type PublicPromotion = z.infer<typeof publicPromotionSchema>;

export const promotionReportReasonSchema = z.enum([
  'spam',
  'misleading_offer',
  'prohibited_content',
  'personal_data',
  'other',
]);
export const reportPromotionSchema = z.object({
  reason: promotionReportReasonSchema,
  details: z.string().trim().min(3).max(600).nullable(),
});
export type ReportPromotion = z.infer<typeof reportPromotionSchema>;

export const adminPromotionReportSchema = z.object({
  id: uuidSchema,
  promotionId: uuidSchema,
  businessName: z.string(),
  title: z.string(),
  description: z.string(),
  status: promotionStatusSchema,
  reason: promotionReportReasonSchema,
  details: z.string().nullable(),
});
export type AdminPromotionReport = z.infer<typeof adminPromotionReportSchema>;

export const promotionDecisionSchema = z.object({
  decision: z.enum(['dismiss', 'pause', 'remove']),
  reason: z.string().trim().min(5).max(600),
});
export type PromotionDecision = z.infer<typeof promotionDecisionSchema>;
