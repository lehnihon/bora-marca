import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { PageHeading } from '../../../../components/PageHeading';
import { loadAgenda } from '../../../../lib/api/booking';
import { loadBusinessEdit } from '../../../../lib/api/business';
import { parseAgendaQuery } from '../../../../screens/appointments/agenda-query';
import { OperationalAlertsForm } from '../../../../screens/appointments/OperationalAlertsForm';
import { ToolsForm } from '../../../../screens/business/ToolsForm';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'O que o cliente pode fazer' };

export default async function Page({ params }: PageProps<'/business/[businessId]/tools'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const [data, agenda] = await Promise.all([
    loadBusinessEdit(businessId),
    loadAgenda(businessId, { from: parseAgendaQuery({}).date, days: '1' }),
  ]);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  // A agenda diz se esta pessoa administra os avisos; sem resposta, o bloco não aparece.
  const alerts = agenda.status === 'ok' ? agenda.agenda.operationalAlerts : null;
  return (
    <div className="flex flex-col gap-6">
      <PageHeading back={`${routes.business}/${businessId}`} title="O que o cliente pode fazer" />
      <ToolsForm businessId={businessId} initial={data.business.tools} />
      {alerts === null ? null : <OperationalAlertsForm businessId={businessId} enabled={alerts} />}
    </div>
  );
}
