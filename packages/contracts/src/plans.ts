import { z } from 'zod';

import { uuidSchema } from './primitives.js';

export const planCodeSchema = z.enum(['free', 'professional_plus', 'customer_pro']);
export type PlanCode = z.infer<typeof planCodeSchema>;

export const grantSourceSchema = z.enum(['manual_grant', 'promotional_grant']);

/** Concessão manual, sem cobrança. O profissional exige o negócio; o cliente, não. */
export const grantSubscriptionSchema = z
  .object({
    planCode: z.enum(['professional_plus', 'customer_pro']),
    userEmail: z.email(),
    businessSlug: z.string().min(1).max(140).nullable(),
    days: z.number().int().min(1).max(366),
    source: grantSourceSchema,
    reason: z.string().trim().min(5).max(300),
  })
  .refine((value) => (value.planCode === 'professional_plus') === (value.businessSlug !== null), {
    path: ['businessSlug'],
    error: 'Informe o negócio somente no plano profissional.',
  });
export type GrantSubscription = z.infer<typeof grantSubscriptionSchema>;

export const cancelSubscriptionSchema = z.object({ reason: z.string().trim().min(5).max(300) });

export const adminSubscriptionSchema = z.object({
  id: uuidSchema,
  planCode: planCodeSchema,
  userEmail: z.string(),
  businessName: z.string().nullable(),
  source: z.string(),
  reason: z.string().nullable(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
});
export type AdminSubscription = z.infer<typeof adminSubscriptionSchema>;

export const myPlanSchema = z.object({
  /** Selo “Cliente Pro”: é só o plano ativo, não é verificação nem garantia de pagamento. */
  customerPro: z.object({ endsAt: z.iso.datetime() }).nullable(),
  professional: z.array(z.object({ businessName: z.string(), endsAt: z.iso.datetime() })),
  monthlyCreditQuota: z.number().int().min(0),
});
export type MyPlan = z.infer<typeof myPlanSchema>;
