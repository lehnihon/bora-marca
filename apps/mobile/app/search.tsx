import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../components/RequireSession';
import { routes } from '../lib/navigation';
import { SearchScreen } from '../screens/search/SearchScreen';

export default function SearchRoute() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  return (
    <RequireSession next={routes.search}>
      <SearchScreen category={category} />
    </RequireSession>
  );
}
