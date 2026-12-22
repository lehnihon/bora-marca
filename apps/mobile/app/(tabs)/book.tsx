import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BookScreen } from '../../screens/booking/BookScreen';

export default function BookTabRoute() {
  const { mode, name } = useLocalSearchParams<{ mode?: string; name?: string }>();
  return (
    <RequireSession next={routes.book}>
      <BookScreen key={`${mode ?? ''}:${name ?? ''}`} mode={mode} name={name} />
    </RequireSession>
  );
}
