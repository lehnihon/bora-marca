import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ProductsScreen } from '../../screens/business/ProductsScreen';

export default function ProductsScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ProductsScreen businessId={businessId} />
    </RequireSession>
  );
}
