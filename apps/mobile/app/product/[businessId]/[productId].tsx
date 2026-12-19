import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../../components/RequireSession';
import { routes } from '../../../lib/navigation';
import { ProductFormScreen } from '../../../screens/business/ProductFormScreen';

export default function ProductFormScreenRoute() {
  const { businessId, productId } = useLocalSearchParams<{
    businessId: string;
    productId: string;
  }>();
  return (
    <RequireSession next={routes.business}>
      <ProductFormScreen businessId={businessId} productId={productId} />
    </RequireSession>
  );
}
