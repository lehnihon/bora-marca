import {
  type GrantPhotoBonus,
  type GrantSubscription,
  isProfessionalPlan,
} from '@bora-marca/contracts';
import { z } from 'zod';

export const grantFormSchema = z
  .object({
    planCode: z
      .enum(['professional_plus', 'professional_multi', 'customer_pro', ''])
      .refine(Boolean, 'Escolha o plano.'),
    userEmail: z.string().trim().pipe(z.email('Informe um e-mail válido.')),
    businessSlug: z.string().trim().max(140, 'Use até 140 caracteres.'),
    days: z.string().regex(/^([1-9]\d?|[12]\d\d|3[0-5]\d|36[0-6])$/, 'Informe de 1 a 366 dias.'),
    source: z.enum(['manual_grant', 'promotional_grant']),
    reason: z.string().trim().min(5, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
  })
  .refine((value) => !isProfessionalPlan(value.planCode) || value.businessSlug !== '', {
    path: ['businessSlug'],
    error: 'Informe o endereço do negócio.',
  });
export type GrantFormValues = z.infer<typeof grantFormSchema>;

export const toGrant = (values: GrantFormValues) => ({
  planCode: values.planCode as GrantSubscription['planCode'],
  userEmail: values.userEmail.trim(),
  businessSlug: isProfessionalPlan(values.planCode) ? values.businessSlug.trim() : null,
  days: Number(values.days),
  source: values.source,
  reason: values.reason.trim(),
});

export const cancelFormSchema = z.object({
  reason: z.string().trim().min(5, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
export type CancelFormValues = z.infer<typeof cancelFormSchema>;

export const photoBonusFormSchema = z.object({
  businessSlug: z
    .string()
    .trim()
    .min(1, 'Informe o endereço do negócio.')
    .max(140, 'Use até 140 caracteres.'),
  amount: z.enum(['1', '2'], { error: 'Escolha 1 ou 2 fotos.' }),
  days: z.string().regex(/^[1-7]$/, 'Informe de 1 a 7 dias.'),
  reason: z.string().trim().min(5, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
export type PhotoBonusFormValues = z.infer<typeof photoBonusFormSchema>;

export const toPhotoBonus = (values: PhotoBonusFormValues): GrantPhotoBonus => ({
  businessSlug: values.businessSlug.trim(),
  amount: Number(values.amount),
  days: Number(values.days),
  reason: values.reason.trim(),
});
