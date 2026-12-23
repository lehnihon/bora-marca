import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ItemsScreen } from '../../screens/business/ItemsScreen';

export default function ItemsScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ItemsScreen businessId={businessId} />
    </RequireSession>
  );
}
