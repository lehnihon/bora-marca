import 'server-only';

import type { MemberHome } from '../../screens/HomeScreen';
import { loadAppointments } from './booking';
import { loadFavorites, loadProfessionals } from './client-app';
import { loadSearch } from './search';
import { loadViewerOrigin } from './viewer-origin';

const UPCOMING = new Set(['confirmed', 'on_the_way', 'in_progress']);

/** Cada bloco é independente: o que falhar fica vazio e o resto do Início aparece. */
export async function loadMemberHome(now = new Date()): Promise<MemberHome> {
  const [search, appointments, favorites] = await Promise.all([
    loadSearch({}),
    loadAppointments(),
    loadFavorites(),
  ]);
  const found = search.status === 'ok' ? search : null;
  const professionals = found ? await loadProfessionals(found.city.slug) : null;
  const next =
    appointments.status === 'ok'
      ? (appointments.items
          .filter((item) => UPCOMING.has(item.status) && new Date(item.endsAt) > now)
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0] ?? null)
      : null;
  return {
    next,
    favorites,
    categories: found?.categories ?? [],
    professionals: professionals ?? [],
    businesses: found?.results?.items.slice(0, 6) ?? [],
    citySlug: found?.city.slug ?? null,
    located: (await loadViewerOrigin()) !== undefined,
  };
}
