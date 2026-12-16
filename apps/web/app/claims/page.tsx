import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadMyClaims } from '../../lib/api/claims';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { MyClaimsScreen } from '../../screens/claims/MyClaimsScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Minhas reivindicações' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.claims)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadMyClaims();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <MyClaimsScreen claims={data.claims} />;
}
