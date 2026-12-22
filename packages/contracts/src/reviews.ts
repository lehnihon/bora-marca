import { z } from 'zod';

import { uuidSchema } from './primitives.js';

export const reviewSourceSchema = z.enum(['appointment', 'service_request', 'order']);
export type ReviewSource = z.infer<typeof reviewSourceSchema>;

export const reviewStatusSchema = z.enum(['published', 'hidden', 'removed']);

export const reviewContentSchema = z.object({
  rating: z.number().int().min(1).max(5),
});
export type ReviewContent = z.infer<typeof reviewContentSchema>;

export const createReviewSchema = reviewContentSchema.extend({
  sourceType: reviewSourceSchema,
  sourceId: uuidSchema,
});
export type CreateReview = z.infer<typeof createReviewSchema>;

export const ownReviewSchema = z.object({
  /** Verdadeiro quando ainda dá para avaliar esta contratação. */
  eligible: z.boolean(),
  review: reviewContentSchema
    .extend({
      id: uuidSchema,
      status: reviewStatusSchema,
      editable: z.boolean(),
      editableUntil: z.iso.datetime(),
      /** Só em avaliação ocultada: o motivo e a situação do recurso do autor. */
      moderation: z
        .object({
          reason: z.string(),
          appeal: z.enum(['available', 'pending', 'upheld']),
          decisionReason: z.string().nullable(),
        })
        .nullable(),
    })
    .nullable(),
});
export type OwnReview = z.infer<typeof ownReviewSchema>;

export const publicReviewsSchema = z.object({
  businessName: z.string(),
  /** Uma casa decimal; nula sem avaliações. Sempre exibida junto com `count`. */
  average: z.number().min(1).max(5).nullable(),
  count: z.number().int().min(0),
  items: z.array(
    reviewContentSchema.extend({
      id: uuidSchema,
      authorName: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type PublicReviews = z.infer<typeof publicReviewsSchema>;

export const reviewReportReasonSchema = z.enum([
  'spam',
  'offensive',
  'harassment',
  'discrimination',
  'personal_data',
  'conflict_of_interest',
  'not_related_to_engagement',
  'fake',
  'other',
]);
export type ReviewReportReason = z.infer<typeof reviewReportReasonSchema>;

export const reportReviewSchema = z.object({
  reason: reviewReportReasonSchema,
  details: z.string().trim().min(3).max(500).nullable(),
});
export type ReportReview = z.infer<typeof reportReviewSchema>;

/** Identifica o que foi afetado por uma ação sem outro retorno. */
export const affectedIdSchema = z.object({ id: uuidSchema });

export const adminReviewReportSchema = z.object({
  id: uuidSchema,
  businessName: z.string(),
  reason: reviewReportReasonSchema,
  details: z.string().nullable(),
  rating: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type AdminReviewReport = z.infer<typeof adminReviewReportSchema>;

export const appealReviewSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Explique em pelo menos 10 caracteres.')
    .max(500, 'Use até 500 caracteres.'),
});
export type AppealReview = z.infer<typeof appealReviewSchema>;

export const adminReviewAppealSchema = z.object({
  reviewId: uuidSchema,
  businessName: z.string(),
  rating: z.number().int(),
  moderationReason: z.string(),
  appealReason: z.string(),
  appealedAt: z.iso.datetime(),
});
export type AdminReviewAppeal = z.infer<typeof adminReviewAppealSchema>;
