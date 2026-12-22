import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { AppointmentsScreen } from '../../screens/appointments/AppointmentsScreen';

export default function AppointmentsRoute() {
  return (
    <RequireSession next={routes.appointments}>
      <AppointmentsScreen />
    </RequireSession>
  );
}
