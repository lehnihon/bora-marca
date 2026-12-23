import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadRegistrationDirectory } from '../../../lib/api/business';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { FindProfileScreen } from '../../../screens/business/FindProfileScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Já estou na lista' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.business}/find`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  if (session.me.accountType !== 'professional') redirect(routes.business);
  const directory = await loadRegistrationDirectory();
  if (!directory) return <ServiceUnavailableScreen />;
  return <FindProfileScreen citySlug={directory.city.slug} />;
}
