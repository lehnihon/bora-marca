import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { HoursScreen } from '../../screens/business/HoursScreen';

export default function HoursScreenRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <HoursScreen businessId={businessId} />
    </RequireSession>
  );
}
