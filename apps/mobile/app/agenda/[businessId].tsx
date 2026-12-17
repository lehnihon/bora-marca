import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { AgendaScreen } from '../../screens/agenda/AgendaScreen';

export default function AgendaRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <AgendaScreen businessId={businessId} />
    </RequireSession>
  );
}
