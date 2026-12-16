import { adminSubscriptionSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';
import { z } from 'zod';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { SubscriptionsScreen } from '../../screens/subscriptions/SubscriptionsScreen';

export const metadata: Metadata = { title: 'Planos concedidos' };

export default async function SubscriptionsPage() {
  const access = await requireStaff(routes.subscriptions, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).request('/admin/subscriptions', z.array(adminSubscriptionSchema));
  return (
    <BackofficeFrame access={access}>
      <SubscriptionsScreen initial={initial} />
    </BackofficeFrame>
  );
}
