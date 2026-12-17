import { adminPlanPriceSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';
import { z } from 'zod';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { PlanPricesScreen } from '../../screens/plans/PlanPricesScreen';

export const metadata: Metadata = { title: 'Preços dos planos' };

export default async function PlanPricesPage() {
  const access = await requireStaff(routes.planPrices, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).request('/admin/plan-prices', z.array(adminPlanPriceSchema));
  return (
    <BackofficeFrame access={access}>
      <PlanPricesScreen initial={initial} />
    </BackofficeFrame>
  );
}
