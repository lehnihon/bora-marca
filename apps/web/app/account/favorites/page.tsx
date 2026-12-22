import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadFavorites } from '../../../lib/api/client-app';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { FavoritesScreen } from '../../../screens/account/FavoritesScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Favoritos' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent('/account/favorites')}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  return <FavoritesScreen items={await loadFavorites()} />;
}
