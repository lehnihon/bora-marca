import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadFavorites } from '../../lib/api/client-app';
import { loadSearch } from '../../lib/api/search';
import { getSession } from '../../lib/api/server';
import { loadViewerOrigin } from '../../lib/api/viewer-origin';
import { routes } from '../../lib/navigation';
import { parseSearchParams, searchHref } from '../../screens/search/search-params';
import { SearchScreen } from '../../screens/search/SearchScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Buscar' };

/** A busca mostra perfis gratuitos, então exige sessão (ADR 0009). */
export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const params = parseSearchParams(await searchParams);
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(searchHref(params))}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadSearch(params);
  if (data.status === 'unavailable') return <ServiceUnavailableScreen />;
  return (
    <SearchScreen
      favorites={(await loadFavorites()).map((item) => item.businessId)}
      data={data}
      located={(await loadViewerOrigin()) !== undefined}
      params={params}
    />
  );
}
