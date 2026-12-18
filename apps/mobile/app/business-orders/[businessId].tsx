import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { OrdersScreen } from '../../screens/orders/OrdersScreen';

export default function BusinessOrdersRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <OrdersScreen businessId={businessId} />
    </RequireSession>
  );
}
