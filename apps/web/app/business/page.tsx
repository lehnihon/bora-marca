import type { Metadata } from 'next';

import { loadManagedBusinesses } from '../../lib/api/business';
import { getSession } from '../../lib/api/server';
import { MyBusinessesScreen } from '../../screens/business/MyBusinessesScreen';
import { BusinessScreen } from '../../screens/BusinessScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Negócios' };

export default async function BusinessPage() {
  const session = await getSession();
  if (session.status !== 'authenticated') return <BusinessScreen />;
  const businesses = await loadManagedBusinesses();
  if (!businesses) return <ServiceUnavailableScreen />;
  if (businesses.length === 0) return <BusinessScreen signedIn />;
  return <MyBusinessesScreen businesses={businesses} />;
}
