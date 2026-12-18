import type { Metadata } from 'next';

import { loadAlerts } from '../lib/api/alerts';
import { BackofficeFrame } from '../components/BackofficeFrame';
import { requireStaff } from '../lib/auth/guard';
import { routes } from '../lib/navigation';
import { OverviewScreen } from '../screens/OverviewScreen';

export const metadata: Metadata = { title: 'Visão geral' };

export default async function OverviewPage() {
  const access = await requireStaff(routes.overview);
  return (
    <BackofficeFrame access={access}>
      {access.status === 'granted' ? (
        <OverviewScreen me={access.me} alerts={await loadAlerts()} />
      ) : null}
    </BackofficeFrame>
  );
}
