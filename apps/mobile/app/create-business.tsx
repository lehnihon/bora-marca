import { RequireSession } from '../components/RequireSession';
import { routes } from '../lib/navigation';
import { CreateBusinessScreen } from '../screens/pro/CreateBusinessScreen';

export default function Route() {
  return (
    <RequireSession next={routes.business}>
      <CreateBusinessScreen />
    </RequireSession>
  );
}
