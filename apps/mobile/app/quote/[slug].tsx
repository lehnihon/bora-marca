import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { DirectRequestScreen } from '../../screens/requests/DirectRequestScreen';

export default function DirectRequestRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireSession next={routes.search}>
      <DirectRequestScreen slug={slug} />
    </RequireSession>
  );
}
