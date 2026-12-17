import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadSearch } from '../../../lib/api/search';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { OpenRequestScreen } from '../../../screens/requests/OpenRequestScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pedir orçamentos' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.requests}/new`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadSearch({});
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <OpenRequestScreen
      city={data.city}
      categories={data.categories}
      neighborhoods={data.neighborhoods}
    />
  );
}
