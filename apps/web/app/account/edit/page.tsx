import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { EditProfileScreen } from '../../../screens/account/EditProfileScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Editar dados' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent('/account/edit')}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  return <EditProfileScreen me={session.me} />;
}
