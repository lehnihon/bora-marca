import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ManagePromotionsScreen } from '../../screens/promotions/ManagePromotionsScreen';

export default function ManagePromotionsRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ManagePromotionsScreen businessId={businessId} />
    </RequireSession>
  );
}
