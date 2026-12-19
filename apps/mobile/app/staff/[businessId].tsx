import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { StaffScreen } from '../../screens/business/StaffScreen';

export default function StaffScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <StaffScreen businessId={businessId} />
    </RequireSession>
  );
}
