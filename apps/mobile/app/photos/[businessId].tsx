import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessPhotosScreen } from '../../screens/business/BusinessPhotosScreen';

export default function PhotosRoute() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <BusinessPhotosScreen businessId={businessId} />
    </RequireSession>
  );
}
