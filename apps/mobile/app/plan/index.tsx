import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { PlanScreen } from '../../screens/plans/PlanScreen';

export default function PlanRoute() {
  return (
    <RequireSession next={routes.plans}>
      <PlanScreen />
    </RequireSession>
  );
}
