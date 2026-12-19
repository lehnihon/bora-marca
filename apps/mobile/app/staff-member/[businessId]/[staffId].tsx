import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../../components/RequireSession';
import { routes } from '../../../lib/navigation';
import { StaffFormScreen } from '../../../screens/business/StaffFormScreen';

export default function StaffFormScreenRoute() {
  const { businessId, staffId } = useLocalSearchParams<{ businessId: string; staffId: string }>();
  return (
    <RequireSession next={routes.business}>
      <StaffFormScreen businessId={businessId} staffId={staffId} />
    </RequireSession>
  );
}
