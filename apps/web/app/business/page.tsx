import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { loadLevel } from '../../lib/api/client-app';
import { loadManagedBusinesses } from '../../lib/api/business';
import { getSession } from '../../lib/api/server';
import { DEFAULT_BUSINESS_COOKIE, pickBusiness } from '../../lib/default-business';
import { routes } from '../../lib/navigation';
import { ProStartScreen } from '../../screens/business/ProStartScreen';
import { BusinessScreen } from '../../screens/BusinessScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Negócios' };

export default async function BusinessPage() {
  const session = await getSession();
  if (session.status !== 'authenticated') return <BusinessScreen />;
  const businesses = await loadManagedBusinesses();
  if (!businesses) return <ServiceUnavailableScreen />;
  const business = pickBusiness(businesses, (await cookies()).get(DEFAULT_BUSINESS_COOKIE)?.value);
  if (!business) return <ProStartScreen level={await loadLevel()} />;
  redirect(`${routes.business}/${business.id}/today`);
}
