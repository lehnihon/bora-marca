import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadRegistrationDirectory } from '../../../lib/api/business';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { CreateBusinessScreen } from '../../../screens/business/CreateBusinessScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Criar meu perfil' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.business}/new`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  if (session.me.accountType !== 'professional') redirect(routes.business);
  const directory = await loadRegistrationDirectory();
  if (!directory) return <ServiceUnavailableScreen />;
  return <CreateBusinessScreen {...directory} />;
}
