import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { BusinessProfileScreen } from '../../screens/profiles/BusinessProfileScreen';

export default function BusinessProfileRoute() {
  const { slug, tab, items } = useLocalSearchParams<{
    slug: string;
    tab?: string;
    items?: string;
  }>();
  return (
    <RequireSession next={routes.search}>
      <BusinessProfileScreen
        slug={slug}
        tab={
          tab === 'reviews' || tab === 'about' || tab === 'items' ? tab : items ? 'items' : 'about'
        }
        chosen={items}
      />
    </RequireSession>
  );
}
