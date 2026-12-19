import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ProfileReviewsScreen } from '../../screens/reviews/ProfileReviewsScreen';

export default function ProfileReviewsRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireSession next={routes.search}>
      <ProfileReviewsScreen slug={slug} />
    </RequireSession>
  );
}
