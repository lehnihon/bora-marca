import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { SearchScreen } from '../../screens/search/SearchScreen';

export default function SearchRoute() {
  return (
    <RequireSession next={routes.search}>
      <SearchScreen />
    </RequireSession>
  );
}
