import { RequireSession } from '../components/RequireSession';
import { routes } from '../lib/navigation';
import { FavoritesScreen } from '../screens/account/FavoritesScreen';

export default function FavoritesRoute() {
  return (
    <RequireSession next={routes.favorites}>
      <FavoritesScreen />
    </RequireSession>
  );
}
