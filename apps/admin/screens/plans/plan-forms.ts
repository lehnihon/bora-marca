import { planAmountSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { toMinorUnits } from '../../lib/forms/canonical';

export const planPriceFormSchema = z.object({
  planCode: z
    .enum(['professional_plus', 'professional_multi', 'customer_pro', ''])
    .refine(Boolean, 'Escolha o plano.'),
  amount: z
    .number({ error: 'Informe o valor mensal.' })
    .refine((value) => planAmountSchema.safeParse(toMinorUnits(value)).success, {
      error: 'O valor mensal vai de R$ 1,00 a R$ 10.000,00.',
    }),
});
export type PlanPriceFormValues = z.infer<typeof planPriceFormSchema>;

export const formatBrl = (amountMinor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amountMinor / 100);
