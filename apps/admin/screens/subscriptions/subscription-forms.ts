import { type GrantSubscription } from '@bora-marca/contracts';
import { z } from 'zod';

export const grantFormSchema = z
  .object({
    planCode: z.enum(['professional_plus', 'customer_pro', '']).refine(Boolean, 'Escolha o plano.'),
    userEmail: z.string().trim().pipe(z.email('Informe um e-mail válido.')),
    businessSlug: z.string().trim().max(140, 'Use até 140 caracteres.'),
    days: z.string().regex(/^([1-9]\d?|[12]\d\d|3[0-5]\d|36[0-6])$/, 'Informe de 1 a 366 dias.'),
    source: z.enum(['manual_grant', 'promotional_grant']),
    reason: z.string().trim().min(5, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
  })
  .refine((value) => value.planCode !== 'professional_plus' || value.businessSlug !== '', {
    path: ['businessSlug'],
    error: 'Informe o endereço do negócio.',
  });
export type GrantFormValues = z.infer<typeof grantFormSchema>;

export const toGrant = (values: GrantFormValues) => ({
  planCode: values.planCode as GrantSubscription['planCode'],
  userEmail: values.userEmail.trim(),
  businessSlug: values.planCode === 'professional_plus' ? values.businessSlug.trim() : null,
  days: Number(values.days),
  source: values.source,
  reason: values.reason.trim(),
});

export const cancelFormSchema = z.object({
  reason: z.string().trim().min(5, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
export type CancelFormValues = z.infer<typeof cancelFormSchema>;
