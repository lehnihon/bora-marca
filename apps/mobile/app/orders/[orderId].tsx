import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { OrderScreen } from '../../screens/orders/OrderScreen';

export default function OrderRoute() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  return (
    <RequireSession next={routes.account}>
      <OrderScreen orderId={orderId} />
    </RequireSession>
  );
}
