import { z } from 'zod';

import { instantSchema, uuidSchema } from './primitives.js';

export const pointRuleSchema = z.enum([
  'recurrence_completed',
  'review_published',
  'punctuality_confirmed',
  'profile_completed',
  'admin_adjustment',
  'reversal',
]);
export type PointRule = z.infer<typeof pointRuleSchema>;

/** Pontos não têm valor financeiro nem são resgatáveis. */
export const pointsSummarySchema = z.object({
  points: z.int(),
  level: z.object({ code: z.string(), name: z.string() }),
  nextLevel: z.object({ name: z.string(), minimumPoints: z.int() }).nullable(),
  entries: z.array(
    z.object({ id: uuidSchema, points: z.int(), rule: pointRuleSchema, createdAt: instantSchema }),
  ),
});
export type PointsSummary = z.infer<typeof pointsSummarySchema>;

/** Liberação temporária de fornecedor (nível 3): 2 fotos extras por 7 dias em um negócio que a pessoa administra. */
export const providerUnlockSchema = z.object({
  id: uuidSchema,
  expiresAt: instantSchema,
  status: z.enum(['available', 'activated', 'expired']),
  photoBonusEndsAt: instantSchema.nullable(),
});
export type ProviderUnlock = z.infer<typeof providerUnlockSchema>;

export const providerUnlocksSchema = z.array(providerUnlockSchema);

export const activateProviderUnlockSchema = z.object({ businessId: uuidSchema });
export type ActivateProviderUnlock = z.infer<typeof activateProviderUnlockSchema>;
