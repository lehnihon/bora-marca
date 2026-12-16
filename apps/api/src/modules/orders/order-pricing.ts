import type { CreateOrder } from '@bora-marca/contracts';

import { invalidOptions, itemUnavailable } from './order.errors.js';
import type { NewItem, ProductRow } from './order.repository.js';

interface Group {
  readonly id: string;
  readonly productId: string;
  readonly minSelections: number;
  readonly maxSelections: number;
}
interface Option {
  readonly id: string;
  readonly groupId: string;
  readonly name: string;
  readonly additionalPriceMinor: number;
}

/**
 * Recalcula o pedido só com o que está no catálogo agora. `line = quantidade × (preço + adicionais)`
 * (DATABASE_SCHEMA §4.7); item sem preço fixo não vira pedido interno.
 */
export function priceItems(
  requested: CreateOrder['items'],
  products: readonly ProductRow[],
  groups: readonly Group[],
  options: readonly Option[],
): { lines: NewItem[]; subtotalMinor: number } {
  const lines = requested.map(({ productId, quantity, optionIds }) => {
    const product = products.find((item) => item.id === productId);
    if (
      !product ||
      product.priceType !== 'fixed' ||
      product.priceMinMinor === null ||
      product.fulfillmentMode === 'delivery'
    ) {
      throw itemUnavailable();
    }
    const own = groups.filter((group) => group.productId === productId);
    const chosen = [...new Set(optionIds)].map((id) => {
      const option = options.find((item) => item.id === id);
      if (!option || !own.some((group) => group.id === option.groupId)) throw invalidOptions();
      return option;
    });
    for (const group of own) {
      const count = chosen.filter((option) => option.groupId === group.id).length;
      if (count < group.minSelections || count > group.maxSelections) throw invalidOptions();
    }
    const unit = product.priceMinMinor;
    const extras = chosen.reduce((sum, option) => sum + option.additionalPriceMinor, 0);
    return {
      item: {
        productId,
        productNameSnapshot: product.name,
        unitPriceMinorSnapshot: unit,
        quantity,
        lineTotalMinor: quantity * (unit + extras),
        preparationMinutesSnapshot: product.preparationMinutes,
      },
      options: chosen.map((option) => ({
        productOptionId: option.id,
        optionNameSnapshot: option.name,
        unitAdditionalPriceMinorSnapshot: option.additionalPriceMinor,
      })),
    };
  });
  return { lines, subtotalMinor: lines.reduce((sum, line) => sum + line.item.lineTotalMinor, 0) };
}
