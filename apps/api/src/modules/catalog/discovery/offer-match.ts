/** Filtros de tipo e preço: valem sobre o que o negócio publica, sem tratar “sob consulta” como zero. */
import type { OfferKind, PriceFilter } from '@bora-marca/contracts';

interface Priced {
  readonly priceType: string;
}

export interface OfferedItems {
  readonly services: readonly (Priced & { readonly bookingMode: string })[];
  readonly products: readonly (Priced & { readonly productKind: string })[];
  /** Declarou categorias de orçamento. */
  readonly takesQuotes: boolean;
}

export function matchesOffer(
  { services, products, takesQuotes }: OfferedItems,
  offer: OfferKind | undefined,
  price: PriceFilter | undefined,
): boolean {
  if (!offer && !price) return true;
  const items: Priced[] = [
    ...services.filter(
      (item) =>
        !offer ||
        (offer === 'scheduled_service' && item.bookingMode === 'scheduled') ||
        (offer === 'quote_service' && item.bookingMode === 'on_demand'),
    ),
    ...products.filter((item) => !offer || offer === item.productKind),
  ];
  // Sem item do tipo pedido, quem atende por orçamento ainda vale como “sob consulta”.
  const quoteOnly = items.length === 0 && takesQuotes && (!offer || offer === 'quote_service');
  if (!price) return items.length > 0 || quoteOnly;
  if (price === 'informed') return items.some((item) => item.priceType !== 'on_request');
  return quoteOnly || items.some((item) => item.priceType === 'on_request');
}
