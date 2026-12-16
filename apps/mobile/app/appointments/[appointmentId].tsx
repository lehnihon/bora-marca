import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { AppointmentScreen } from '../../screens/appointments/AppointmentScreen';

export default function AppointmentRoute() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  return (
    <RequireSession next={routes.appointments}>
      <AppointmentScreen appointmentId={appointmentId} />
    </RequireSession>
  );
}
