import { z } from 'zod';

import { uuidSchema } from './primitives.js';

export const paidPlanCodeSchema = z.enum([
  'professional_plus',
  'professional_multi',
  'customer_pro',
]);
export type PaidPlanCode = z.infer<typeof paidPlanCodeSchema>;

export const planCodeSchema = z.enum(['free', ...paidPlanCodeSchema.options]);
export type PlanCode = z.infer<typeof planCodeSchema>;

/** Planos ligados a um negócio: o Plus (1 negócio) e o Plus 3 (até 3, ADR 0029). */
export const isProfessionalPlan = (code: string) =>
  code === 'professional_plus' || code === 'professional_multi';

export const grantSourceSchema = z.enum(['manual_grant', 'promotional_grant']);

/** Concessão manual, sem cobrança. O profissional exige o negócio; o cliente, não. */
export const grantSubscriptionSchema = z
  .object({
    planCode: paidPlanCodeSchema,
    userEmail: z.email(),
    businessSlug: z.string().min(1).max(140).nullable(),
    days: z.number().int().min(1).max(366),
    source: grantSourceSchema,
    reason: z.string().trim().min(5).max(300),
  })
  .refine((value) => isProfessionalPlan(value.planCode) === (value.businessSlug !== null), {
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

/** Estado da cobrança de um plano vigente; concessão manual não tem `subscriptionId` pago. */
export const planBillingSchema = z.object({
  subscriptionId: uuidSchema,
  /** `true` quando a assinatura é cobrada pela AbacatePay e pode ser cancelada pelo titular. */
  billed: z.boolean(),
  /** Cancelamento pedido: o direito segue até `endsAt` e não renova. */
  cancelRequested: z.boolean(),
  /** A última cobrança foi recusada; o direito segue até `endsAt`. */
  paymentFailed: z.boolean(),
});

export const myPlanSchema = z.object({
  /** Selo “Cliente Pro”: é só o plano ativo, não é verificação nem garantia de pagamento. */
  customerPro: z.object({ endsAt: z.iso.datetime() }).extend(planBillingSchema.shape).nullable(),
  professional: z.array(
    z
      .object({
        planCode: z.enum(['professional_plus', 'professional_multi']),
        businessName: z.string(),
        endsAt: z.iso.datetime(),
      })
      .extend(planBillingSchema.shape),
  ),
  monthlyCreditQuota: z.number().int().min(0),
});
export type MyPlan = z.infer<typeof myPlanSchema>;

/** Valor mensal em centavos; vale só para novas assinaturas. Mínimo de R$ 1,00 da AbacatePay. */
export const planAmountSchema = z.number().int().min(100).max(1_000_000);

/** Plano à venda e seu preço vigente (`null` até o admin definir). */
export const planOfferSchema = z.object({
  code: paidPlanCodeSchema,
  name: z.string(),
  audience: z.enum(['professional', 'customer']),
  amountMinor: z.number().int().nullable(),
  currency: z.literal('BRL'),
  cycle: z.literal('monthly'),
});
export type PlanOffer = z.infer<typeof planOfferSchema>;

export const checkoutRequestSchema = z
  .object({
    planCode: paidPlanCodeSchema,
    businessSlug: z.string().min(1).max(140).nullable(),
  })
  .refine((value) => isProfessionalPlan(value.planCode) === (value.businessSlug !== null), {
    path: ['businessSlug'],
    error: 'Informe o negócio somente no plano profissional.',
  });
export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;

export const checkoutResponseSchema = z.object({ url: z.url() });
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;

export const setPlanPriceSchema = z.strictObject({
  planCode: paidPlanCodeSchema,
  amountMinor: planAmountSchema,
});
export type SetPlanPrice = z.infer<typeof setPlanPriceSchema>;

export const adminPlanPriceSchema = z.object({
  id: uuidSchema,
  planCode: paidPlanCodeSchema,
  amountMinor: z.number().int(),
  status: z.enum(['active', 'archived']),
  createdAt: z.iso.datetime(),
});
export type AdminPlanPrice = z.infer<typeof adminPlanPriceSchema>;

/** Capacidade temporária da plataforma: até 2 fotos extras por até 7 dias (ADR 0013). Não é cupom nem crédito. */
export const grantPhotoBonusSchema = z.object({
  businessSlug: z.string().min(1).max(140),
  amount: z.number().int().min(1).max(2),
  days: z.number().int().min(1).max(7),
  reason: z.string().trim().min(5).max(300),
});
export type GrantPhotoBonus = z.infer<typeof grantPhotoBonusSchema>;

export const photoBonusGrantedSchema = z.object({
  id: uuidSchema,
  endsAt: z.iso.datetime(),
});

/** Nome do plano pago que vale para o negócio; o Plus 3 cobre todos os do titular (ADR 0029). */
export function businessPlanName(plan: MyPlan, businessName: string): string | null {
  if (plan.professional.some((item) => item.planCode === 'professional_multi')) {
    return 'Profissional Plus 3';
  }
  return plan.professional.some((item) => item.businessName === businessName)
    ? 'Profissional Plus'
    : null;
}
