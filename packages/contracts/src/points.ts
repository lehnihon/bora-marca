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
