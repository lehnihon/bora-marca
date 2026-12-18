import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ShopScreen } from '../../screens/orders/ShopScreen';

export default function ShopRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireSession next={routes.search}>
      <ShopScreen slug={slug} />
    </RequireSession>
  );
}
