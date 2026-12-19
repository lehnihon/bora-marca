import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessProfileScreen } from '../../screens/profiles/BusinessProfileScreen';

export default function BusinessProfileRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireSession next={routes.search}>
      <BusinessProfileScreen slug={slug} />
    </RequireSession>
  );
}
