import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadInbox } from '../../../../lib/api/requests';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { RequestsScreen } from '../../../../screens/requests/RequestsScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pedidos recebidos' };

export default async function Page({ params }: PageProps<'/business/[businessId]/requests'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(
      `${routes.signIn}?next=${encodeURIComponent(`${routes.business}/${businessId}/requests`)}`,
    );
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadInbox(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <RequestsScreen
      title="Pedidos recebidos"
      back={`${routes.business}/${businessId}`}
      items={data.requests}
      empty="Nenhum pedido de orçamento por enquanto."
    />
  );
}
