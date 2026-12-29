import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadPoints } from '../../lib/api/points';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { PointsScreen } from '../../screens/points/PointsScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pontos e nível' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent('/points')}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadPoints();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <PointsScreen
      accountType={session.me.accountType}
      summary={data.summary}
      unlocks={data.unlocks}
      businesses={data.businesses}
    />
  );
}
