import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { LocationScreen } from '../../screens/business/LocationScreen';

export default function LocationScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <LocationScreen businessId={businessId} />
    </RequireSession>
  );
}
