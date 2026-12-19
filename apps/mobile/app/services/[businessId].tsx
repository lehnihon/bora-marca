import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ServicesScreen } from '../../screens/business/ServicesScreen';

export default function ServicesScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ServicesScreen businessId={businessId} />
    </RequireSession>
  );
}
