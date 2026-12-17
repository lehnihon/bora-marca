import { z } from 'zod';

import { uuidSchema } from './primitives.js';

/** As três contratações que podem ter a conclusão contestada. */
export const disputeSourceSchema = z.enum(['appointment', 'service_request', 'order']);
export type DisputeSource = z.infer<typeof disputeSourceSchema>;

export const adminDisputeSchema = z.object({
  sourceType: disputeSourceSchema,
  sourceId: uuidSchema,
  businessName: z.string(),
  /** Quem abriu a contestação, só pelo papel na contratação. */
  openedBy: z.enum(['customer', 'provider']),
  reason: z.string(),
  openedAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
});
export type AdminDispute = z.infer<typeof adminDisputeSchema>;

/**
 * `dismiss`: a contestação não procede e a conclusão volta a valer. `invalidate`: a execução é revertida e a
 * contratação deixa de contar para avaliações e pontos. Nenhuma das duas altera pagamento nem apaga histórico.
 */
export const resolveDisputeSchema = z.strictObject({
  decision: z.enum(['dismiss', 'invalidate']),
  reason: z.string().trim().min(5).max(600),
});
export type ResolveDispute = z.infer<typeof resolveDisputeSchema>;
