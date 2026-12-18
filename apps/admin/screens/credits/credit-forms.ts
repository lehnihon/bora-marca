import { type CreditAdjustment } from '@bora-marca/contracts';
import { z } from 'zod';

export const creditFormSchema = z.object({
  operation: z.enum(['grant', 'revoke']),
  userEmail: z.string().trim().pipe(z.email('Informe um e-mail válido.')),
  quantity: z.string().regex(/^[1-5]$/, 'Informe de 1 a 5 créditos.'),
  reason: z.string().trim().min(5, 'Explique o motivo.').max(500, 'Use até 500 caracteres.'),
});
export type CreditFormValues = z.infer<typeof creditFormSchema>;

export const toCreditAdjustment = (values: CreditFormValues): CreditAdjustment =>
  values.operation === 'grant'
    ? {
        operation: 'grant',
        userEmail: values.userEmail.trim(),
        quantity: Number(values.quantity),
        reason: values.reason.trim(),
      }
    : { operation: 'revoke', userEmail: values.userEmail.trim(), reason: values.reason.trim() };
