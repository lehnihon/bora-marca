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
  /** `order` vai de 1 (Bronze) ao total de `levels` (Diamante). */
  level: z.object({ code: z.string(), name: z.string(), order: z.int().min(1) }),
  levels: z.array(
    z.object({ order: z.int().min(1), name: z.string(), minimumPoints: z.int().min(0) }),
  ),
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

/** Extrato de uma conta para a equipe. A busca é por POST para o e-mail não ir em URL nem em log. */
export const pointLookupSchema = z.object({ userEmail: z.email() });
export type PointLookup = z.infer<typeof pointLookupSchema>;

export const adminPointLedgerSchema = z.object({
  points: z.int(),
  entries: z.array(
    z.object({
      id: uuidSchema,
      points: z.int(),
      rule: pointRuleSchema,
      createdAt: instantSchema,
      /** Só lançamentos que ainda podem ser estornados. */
      reversible: z.boolean(),
    }),
  ),
});
export type AdminPointLedger = z.infer<typeof adminPointLedgerSchema>;

export const pointReversalSchema = z.object({
  transactionId: uuidSchema,
  reason: z.string().trim().min(5).max(500),
});
export type PointReversal = z.infer<typeof pointReversalSchema>;
