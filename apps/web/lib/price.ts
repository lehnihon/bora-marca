import type { ReferencePrice } from '@bora-marca/contracts';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = (minor: number | null) => brl.format((minor ?? 0) / 100);

/** Preço de referência em texto (BR-PRICE-001): sem valor é “sob consulta”, nunca zero. */
export function formatPrice(
  price: Pick<ReferencePrice, 'priceType' | 'priceMinMinor' | 'priceMaxMinor'>,
): string {
  switch (price.priceType) {
    case 'fixed':
      return money(price.priceMinMinor);
    case 'from':
      return `a partir de ${money(price.priceMinMinor)}`;
    case 'range':
      return `de ${money(price.priceMinMinor)} a ${money(price.priceMaxMinor)}`;
    case 'on_request':
      return 'sob consulta';
  }
}

export const formatAmount = (minor: number) => brl.format(minor / 100);
