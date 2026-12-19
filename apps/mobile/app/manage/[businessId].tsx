import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessManageScreen } from '../../screens/business/BusinessManageScreen';

export default function BusinessManageScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <BusinessManageScreen businessId={businessId} />
    </RequireSession>
  );
}
