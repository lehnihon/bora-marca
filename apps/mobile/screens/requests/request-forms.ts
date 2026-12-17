import { directPaymentMethodSchema } from '@bora-marca/contracts';
import { z } from 'zod';

export const acceptFormSchema = z.object({
  paymentMethod: z
    .enum([...directPaymentMethodSchema.options, ''])
    .refine(Boolean, 'Escolha como vai pagar.'),
});
export type AcceptFormValues = z.infer<typeof acceptFormSchema>;

export const cancelFormSchema = z.object({
  reason: z.string().trim().min(3, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
