import { agendaSchema, managedBusinessSchema } from '@bora-marca/contracts';

import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { todayIn } from '../../lib/agenda-range';
import { api } from '../../lib/api/client';
import { OperationalAlertsForm } from '../agenda/OperationalAlertsForm';
import { ToolsForm } from './ToolsForm';

/** O que o cliente pode fazer e os avisos da equipe. */
export function BusinessToolsScreen({ businessId }: { readonly businessId: string }) {
  const id = encodeURIComponent(businessId);
  const { resource, reload } = useResource(`business-tools:${businessId}`, async () => {
    const [business, alerts] = await Promise.all([
      api.request(`/businesses/${id}/management`, managedBusinessSchema),
      // A agenda diz se esta pessoa administra os avisos; sem resposta, o bloco não aparece.
      api
        .request(
          `/me/businesses/${id}/agenda?from=${todayIn('America/Sao_Paulo')}&days=1`,
          agendaSchema,
        )
        .then(
          (agenda) => agenda.operationalAlerts,
          () => null,
        ),
    ]);
    return { business, alerts };
  });
  return (
    <Screen>
      <Heading back title="O que o cliente pode fazer" />
      <ResourceView shape="business" resource={resource} loading="Carregando…" onRetry={reload}>
        {({ business, alerts }) => (
          <>
            <ToolsForm businessId={business.id} initial={business.tools} />
            {alerts === null ? null : (
              <OperationalAlertsForm businessId={business.id} enabled={alerts} />
            )}
          </>
        )}
      </ResourceView>
    </Screen>
  );
}
