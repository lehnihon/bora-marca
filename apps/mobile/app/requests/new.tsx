import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { NewRequestScreen } from '../../screens/requests/NewRequestScreen';

export default function NewRequestRoute() {
  return (
    <RequireSession next={routes.requests}>
      <NewRequestScreen />
    </RequireSession>
  );
}
