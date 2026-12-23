import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ProEntryScreen } from '../../screens/pro/ProEntryScreen';

export default function Route() {
  return (
    <RequireSession next={routes.business}>
      <ProEntryScreen />
    </RequireSession>
  );
}
