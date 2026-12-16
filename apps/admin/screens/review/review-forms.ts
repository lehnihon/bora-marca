import { reviewDecisionSchema } from '@bora-marca/contracts';
import { z } from 'zod';

export const decisionFormSchema = z.object({
  decision: z.enum(['approve', 'reject', '']).refine(Boolean, 'Escolha a decisão.'),
  reason: reviewDecisionSchema.shape.reason,
});
export type DecisionFormValues = z.infer<typeof decisionFormSchema>;

export const formatDate = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone }).format(
    new Date(instant),
  );
