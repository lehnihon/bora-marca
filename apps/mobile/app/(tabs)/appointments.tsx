import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { AgendaTabScreen } from '../../screens/AgendaTabScreen';

export default function AppointmentsRoute() {
  return (
    <RequireSession next={routes.appointments}>
      <AgendaTabScreen />
    </RequireSession>
  );
}
