import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { CreditStatus } from '../../components/CreditStatus';
import { loadMyCredits } from '../../lib/api/credits';
import { loadMyRequests } from '../../lib/api/requests';
import { getSession } from '../../lib/api/server';
import { LAUNCH_CITY, routes } from '../../lib/navigation';
import { RequestsScreen } from '../../screens/requests/RequestsScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Propostas' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.requests)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadMyRequests();
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  const credits = await loadMyCredits();
  return (
    <RequestsScreen
      title="Propostas"
      city={LAUNCH_CITY}
      listTitle="Aguardando você"
      lead="Um pedido seu vai para todos os profissionais da categoria que atendem a sua área. Eles respondem com o valor."
      askHref={`${routes.requests}/new`}
      items={data.requests.filter((item) => item.role === 'customer')}
      empty="Você ainda não pediu propostas."
    >
      {credits.status === 'ok' ? <CreditStatus credits={credits.credits} featured /> : null}
    </RequestsScreen>
  );
}
