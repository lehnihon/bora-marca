import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../../components/RequireSession';
import { routes } from '../../../lib/navigation';
import { ServiceFormScreen } from '../../../screens/business/ServiceFormScreen';

export default function ServiceFormScreenRoute() {
  const { businessId, serviceId } = useLocalSearchParams<{
    businessId: string;
    serviceId: string;
  }>();
  return (
    <RequireSession next={routes.business}>
      <ServiceFormScreen businessId={businessId} serviceId={serviceId} />
    </RequireSession>
  );
}
