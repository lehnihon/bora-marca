import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BlocksScreen } from '../../screens/agenda/BlocksScreen';

export default function BlocksRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <BlocksScreen businessId={businessId} />
    </RequireSession>
  );
}
