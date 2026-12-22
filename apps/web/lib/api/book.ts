import 'server-only';

import { categoryOptions } from '../category-options';
import { nextDays } from '../dates';
import type { BookParams } from '../../screens/booking/book-params';
import { loadDayAvailability, loadFavorites, loadProfessionals } from './client-app';
import { loadSearch } from './search';

export async function loadBook(params: BookParams) {
  const search = await loadSearch({});
  if (search.status !== 'ok') return null;
  const { city, categories } = search;
  const [professionals, favorites, availability] = await Promise.all([
    params.mode === 'pro' ? loadProfessionals(city.slug, params.name) : null,
    params.mode === 'pro' ? loadFavorites() : [],
    params.mode === 'time' && params.category && params.date
      ? loadDayAvailability(city.slug, params.category, params.date)
      : null,
  ]);
  return {
    categories: categoryOptions(categories),
    days: nextDays(7, city.timezone),
    professionals,
    favorites: favorites.map((item) => item.businessId),
    availability,
  };
}
