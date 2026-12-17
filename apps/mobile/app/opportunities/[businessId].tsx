import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { OpportunitiesScreen } from '../../screens/requests/OpportunitiesScreen';

export default function OpportunitiesRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <OpportunitiesScreen businessId={businessId} />
    </RequireSession>
  );
}
