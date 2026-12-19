import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { UnclaimedProfileScreen } from '../../screens/claims/UnclaimedProfileScreen';

export default function UnclaimedProfileScreenRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireSession next={routes.search}>
      <UnclaimedProfileScreen slug={slug} />
    </RequireSession>
  );
}
