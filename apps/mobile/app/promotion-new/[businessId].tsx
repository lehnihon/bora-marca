import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { PromotionFormScreen } from '../../screens/promotions/PromotionFormScreen';

export default function NewPromotionRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <PromotionFormScreen businessId={businessId} />
    </RequireSession>
  );
}
