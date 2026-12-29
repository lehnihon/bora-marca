import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadLevel } from '../../lib/api/client-app';
import { loadManagedBusinesses } from '../../lib/api/business';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { ProAccount } from '../../screens/business/ProAccount';
import { ProStartScreen } from '../../screens/business/ProStartScreen';
import { MyBusinessesScreen } from '../../screens/business/MyBusinessesScreen';
import { BusinessScreen } from '../../screens/BusinessScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Negócios' };

export default async function BusinessPage() {
  const session = await getSession();
  if (session.status !== 'authenticated') return <BusinessScreen />;
  if (session.me.accountType === 'customer') return <BusinessScreen signedIn />;
  const businesses = await loadManagedBusinesses();
  if (!businesses) return <ServiceUnavailableScreen />;
  const [first] = businesses;
  if (!first) return <ProStartScreen level={await loadLevel()} />;
  if (businesses.length === 1) redirect(`${routes.business}/${first.id}/today`);
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <MyBusinessesScreen businesses={businesses} />
      <ProAccount level={await loadLevel()} />
    </div>
  );
}
