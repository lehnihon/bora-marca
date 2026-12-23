import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../../components/RequireSession';
import { routes } from '../../../lib/navigation';
import { ItemFormScreen } from '../../../screens/business/ItemFormScreen';

export default function ItemFormScreenRoute() {
  const { businessId, itemId } = useLocalSearchParams<{ businessId: string; itemId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ItemFormScreen businessId={businessId} itemId={itemId} />
    </RequireSession>
  );
}
