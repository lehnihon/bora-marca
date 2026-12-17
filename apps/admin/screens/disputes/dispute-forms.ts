import { resolveDisputeSchema } from '@bora-marca/contracts';
import { z } from 'zod';

export const resolveFormSchema = z.object({
  decision: z.enum(['dismiss', 'invalidate', '']).refine(Boolean, 'Escolha a decisão.'),
  reason: resolveDisputeSchema.shape.reason,
});
export type ResolveFormValues = z.infer<typeof resolveFormSchema>;
