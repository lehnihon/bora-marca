import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { PointsScreen } from '../../screens/points/PointsScreen';

export const metadata: Metadata = { title: 'Pontos' };

export default async function PointsPage() {
  const access = await requireStaff(routes.points, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  return (
    <BackofficeFrame access={access}>
      <PointsScreen />
    </BackofficeFrame>
  );
}
