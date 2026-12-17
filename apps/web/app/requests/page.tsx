import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadMyRequests } from '../../lib/api/requests';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { RequestsScreen } from '../../screens/requests/RequestsScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Meus pedidos' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.requests)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadMyRequests();
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <RequestsScreen
      title="Meus pedidos"
      askHref={`${routes.requests}/new`}
      items={data.requests}
      empty="Você ainda não pediu nenhum orçamento."
    />
  );
}
