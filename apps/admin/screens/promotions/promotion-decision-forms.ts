import { promotionDecisionSchema } from '@bora-marca/contracts';
import { z } from 'zod';

export const promotionDecisionFormSchema = z.object({
  decision: z.enum(['dismiss', 'pause', 'remove', '']).refine(Boolean, 'Escolha a decisão.'),
  reason: promotionDecisionSchema.shape.reason,
});
export type PromotionDecisionFormValues = z.infer<typeof promotionDecisionFormSchema>;
