import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { PointsScreen } from '../../screens/points/PointsScreen';

export default function PointsRoute() {
  return (
    <RequireSession next={routes.points}>
      <PointsScreen />
    </RequireSession>
  );
}
