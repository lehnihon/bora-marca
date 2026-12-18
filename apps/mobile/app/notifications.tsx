import { RequireSession } from '../components/RequireSession';
import { routes } from '../lib/navigation';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';

export default function NotificationsRoute() {
  return (
    <RequireSession next={routes.account}>
      <NotificationsScreen />
    </RequireSession>
  );
}
