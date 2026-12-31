import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessToolsScreen } from '../../screens/business/BusinessToolsScreen';

export default function Route() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <BusinessToolsScreen businessId={businessId} />
    </RequireSession>
  );
}
