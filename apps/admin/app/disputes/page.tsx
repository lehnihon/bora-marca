import { adminDisputeSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';
import { z } from 'zod';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { DisputesScreen } from '../../screens/disputes/DisputesScreen';

export const metadata: Metadata = { title: 'Conclusões contestadas' };

export default async function DisputesPage() {
  const access = await requireStaff(routes.disputes, ['support_agent', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).request('/admin/disputes', z.array(adminDisputeSchema));
  return (
    <BackofficeFrame access={access}>
      <DisputesScreen initial={initial} />
    </BackofficeFrame>
  );
}
