import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BookingScreen } from '../../screens/appointments/BookingScreen';

export default function BookRoute() {
  const { slug, service, date, time } = useLocalSearchParams<{
    slug: string;
    service?: string;
    date?: string;
    time?: string;
  }>();
  return (
    <RequireSession next={routes.search}>
      <BookingScreen slug={slug} preset={{ serviceId: service, date, time }} />
    </RequireSession>
  );
}
