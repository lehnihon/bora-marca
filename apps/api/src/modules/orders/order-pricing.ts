import type { CreateOrder } from '@bora-marca/contracts';

import { itemUnavailable } from './order.errors.js';
import type { CatalogRow, NewItem } from './order.repository.js';

/**
 * Recalcula o pedido só com o que está no catálogo agora: `line = quantidade × preço`
 * (DATABASE_SCHEMA §4.7). Item sem preço fixo não vira pedido interno.
 */
export function priceItems(
  requested: CreateOrder['items'],
  catalog: readonly CatalogRow[],
): { lines: NewItem[]; subtotalMinor: number } {
  const lines = requested.map(({ itemId, quantity }) => {
    const item = catalog.find((row) => row.id === itemId);
    if (!item || item.priceType !== 'fixed' || item.priceMinMinor === null) {
      throw itemUnavailable();
    }
    return {
      itemId,
      itemNameSnapshot: item.name,
      unitPriceMinorSnapshot: item.priceMinMinor,
      quantity,
      lineTotalMinor: quantity * item.priceMinMinor,
    };
  });
  return { lines, subtotalMinor: lines.reduce((sum, line) => sum + line.lineTotalMinor, 0) };
}
