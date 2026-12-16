import {
  businessSearchQuerySchema,
  type OfferKind,
  offerKindSchema,
  type PriceFilter,
  priceFilterSchema,
  slugSchema,
} from '@bora-marca/contracts';

import { routes } from '../../lib/navigation';

/** Estado da busca: fica na URL, então voltar, recarregar e compartilhar funcionam. */
export interface SearchParams {
  readonly city?: string | undefined;
  readonly q?: string | undefined;
  readonly category?: string | undefined;
  readonly neighborhood?: string | undefined;
  readonly offer?: OfferKind | undefined;
  readonly price?: PriceFilter | undefined;
  readonly cursor?: string | undefined;
}

type RawParams = Readonly<Record<string, string | string[] | undefined>>;

function slug(value: string | string[] | undefined): string | undefined {
  const parsed = slugSchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : undefined;
}

function freeText(value: string | string[] | undefined): string | undefined {
  const parsed = businessSearchQuerySchema.shape.q.safeParse(
    Array.isArray(value) ? value[0] : value,
  );
  return parsed.success ? parsed.data : undefined;
}

export function parseSearchParams(raw: RawParams): SearchParams {
  const cursor = Array.isArray(raw['cursor']) ? raw['cursor'][0] : raw['cursor'];
  return {
    city: slug(raw['city']),
    q: freeText(raw['q']),
    category: slug(raw['category']),
    neighborhood: slug(raw['neighborhood']),
    offer: offerKindSchema.safeParse(raw['offer']).data,
    price: priceFilterSchema.safeParse(raw['price']).data,
    cursor: cursor && /^[A-Za-z0-9_-]{1,512}$/.test(cursor) ? cursor : undefined,
  };
}

export function searchHref(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const key of [
    'city',
    'q',
    'category',
    'neighborhood',
    'offer',
    'price',
    'cursor',
  ] as const) {
    const value = params[key];
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return text ? `${routes.search}?${text}` : routes.search;
}
