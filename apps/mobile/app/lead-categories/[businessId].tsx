import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { LeadCategoriesScreen } from '../../screens/requests/LeadCategoriesScreen';

export default function LeadCategoriesRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <LeadCategoriesScreen businessId={businessId} />
    </RequireSession>
  );
}
