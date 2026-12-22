import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { RequestsScreen } from '../../screens/requests/RequestsScreen';

export default function RequestsRoute() {
  return (
    <RequireSession next={routes.requests}>
      <RequestsScreen />
    </RequireSession>
  );
}
