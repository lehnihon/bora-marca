import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { OrdersScreen } from '../../screens/orders/OrdersScreen';

export default function MyOrdersRoute() {
  return (
    <RequireSession next={routes.account}>
      <OrdersScreen />
    </RequireSession>
  );
}
