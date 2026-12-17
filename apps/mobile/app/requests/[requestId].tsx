import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { RequestScreen } from '../../screens/requests/RequestScreen';

export default function RequestRoute() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  return (
    <RequireSession next={routes.requests}>
      <RequestScreen requestId={requestId} />
    </RequireSession>
  );
}
