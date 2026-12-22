import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { TrackingAccessScreen } from '../../screens/tracking/TrackingAccessScreen';

export const metadata: Metadata = { title: 'Localização em atendimento' };

export default async function TrackingAccessPage() {
  const access = await requireStaff(routes.trackingAccess, ['support_agent', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  return (
    <BackofficeFrame access={access}>
      <TrackingAccessScreen />
    </BackofficeFrame>
  );
}
