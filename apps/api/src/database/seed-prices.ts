import type { PaidPlanCode } from '@bora-marca/contracts';
import { eq } from 'drizzle-orm';

import type { Database } from './client.js';
import { planPrices, plans } from './schema/index.js';

/** Valor mensal inicial, em centavos; o admin pode mudar depois. */
const PRICES: Record<PaidPlanCode, number> = {
  customer_pro: 1490,
  professional_plus: 3990,
  professional_multi: 8990,
};

export async function seedPlanPrices(db: Database): Promise<void> {
  for (const [code, amountMinor] of Object.entries(PRICES)) {
    const [plan] = await db.select({ id: plans.id }).from(plans).where(eq(plans.code, code));
    if (!plan) throw new Error(`plan ${code} not found; run migrations first`);
    // Já há preço vigente: o índice único preserva o que o admin definiu.
    await db.insert(planPrices).values({ planId: plan.id, amountMinor }).onConflictDoNothing();
  }
}
