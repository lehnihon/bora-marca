import { z } from 'zod';

import { instantSchema } from './primitives.js';

/** Teto do saldo único de créditos de ação (ADR 0013). */
export const CREDIT_LIMIT = 5;

export const creditBalanceSchema = z.object({
  balance: z.int().min(0),
  limit: z.int(),
  /** Só com plano pago vigente. */
  nextRechargeAt: instantSchema.nullable(),
});
export type CreditBalance = z.infer<typeof creditBalanceSchema>;

const reason = z.string().trim().min(5).max(500);

export const creditAdjustmentSchema = z.discriminatedUnion('operation', [
  z.object({
    operation: z.literal('grant'),
    userEmail: z.email(),
    quantity: z.int().min(1).max(CREDIT_LIMIT),
    reason,
  }),
  /** Retira o saldo não usado (fraude). Consumos não são editados. */
  z.object({ operation: z.literal('revoke'), userEmail: z.email(), reason }),
]);
export type CreditAdjustment = z.infer<typeof creditAdjustmentSchema>;
