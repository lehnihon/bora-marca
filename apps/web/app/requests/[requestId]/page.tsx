import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadRequest } from '../../../lib/api/requests';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { RequestScreen } from '../../../screens/requests/RequestScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pedido' };

export default async function Page({ params }: PageProps<'/requests/[requestId]'>) {
  const { requestId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.requests}/${requestId}`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadRequest(requestId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <RequestScreen initial={data.request} />;
}
