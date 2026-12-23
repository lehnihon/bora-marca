import { RequireSession } from '../components/RequireSession';
import { routes } from '../lib/navigation';
import { FindProfileScreen } from '../screens/pro/FindProfileScreen';

export default function Route() {
  return (
    <RequireSession next={routes.business}>
      <FindProfileScreen />
    </RequireSession>
  );
}
