/** Filtros de tipo e preço: valem sobre o que o negócio publica, sem tratar “sob consulta” como zero. */
import type { OfferKind, PriceFilter } from '@bora-marca/contracts';

interface Offered {
  readonly priceType: string;
  readonly action: string;
}

export interface OfferedItems {
  readonly items: readonly Offered[];
  /** Declarou categorias de orçamento. */
  readonly takesQuotes: boolean;
}

export function matchesOffer(
  { items: published, takesQuotes }: OfferedItems,
  offer: OfferKind | undefined,
  price: PriceFilter | undefined,
): boolean {
  if (!offer && !price) return true;
  const items = published.filter((item) => !offer || item.action === offer);
  // Sem item do tipo pedido, quem atende por orçamento ainda vale como “sob consulta”.
  const quoteOnly = items.length === 0 && takesQuotes && (!offer || offer === 'quote');
  if (!price) return items.length > 0 || quoteOnly;
  if (price === 'informed') return items.some((item) => item.priceType !== 'on_request');
  return quoteOnly || items.some((item) => item.priceType === 'on_request');
}
