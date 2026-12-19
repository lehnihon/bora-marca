import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessRequestsScreen } from '../../screens/requests/BusinessRequestsScreen';

export default function BusinessRequestsRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <BusinessRequestsScreen businessId={businessId} />
    </RequireSession>
  );
}
