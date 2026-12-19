import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { MyClaimsScreen } from '../../screens/claims/MyClaimsScreen';

export default function MyClaimsScreenRoute() {
  return (
    <RequireSession next={routes.account}>
      <MyClaimsScreen />
    </RequireSession>
  );
}
