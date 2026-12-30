import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BookingScreen } from '../../screens/appointments/BookingScreen';

export default function BookRoute() {
  const { slug, items, date, startsAt, from } = useLocalSearchParams<{
    slug: string;
    items?: string;
    date?: string;
    startsAt?: string;
    from?: string;
  }>();
  return (
    <RequireSession next={routes.search}>
      <BookingScreen slug={slug} preset={{ items, date, startsAt, from }} />
    </RequireSession>
  );
}
