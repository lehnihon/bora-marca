import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BookingScreen } from '../../screens/appointments/BookingScreen';

export default function BookRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <RequireSession next={routes.search}>
      <BookingScreen slug={slug} />
    </RequireSession>
  );
}
