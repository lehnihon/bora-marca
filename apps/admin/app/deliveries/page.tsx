import { failedDeliverySchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';
import { z } from 'zod';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { DeliveriesScreen } from '../../screens/deliveries/DeliveriesScreen';

export const metadata: Metadata = { title: 'Avisos com falha' };

export default async function DeliveriesPage() {
  const access = await requireStaff(routes.deliveries, ['support_agent', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).request('/admin/notification-deliveries/failed', z.array(failedDeliverySchema));
  return (
    <BackofficeFrame access={access}>
      <DeliveriesScreen initial={initial} timeZone={access.me.profile.timezone} />
    </BackofficeFrame>
  );
}
