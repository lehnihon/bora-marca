import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessFormScreen } from '../../screens/business/BusinessFormScreen';

export default function Route() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <BusinessFormScreen businessId={businessId} part="services" />
    </RequireSession>
  );
}
