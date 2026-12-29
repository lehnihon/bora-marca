import {
  CART_MAX_QUANTITY,
  type CartLineInput,
  parseCartParam,
  summarizeCart,
} from '@bora-marca/contracts';

import { formatPrice } from './price';

export type Quantities = Readonly<Record<string, number>>;

/** O que a lista precisa saber de um item, venha do perfil ou das opções de marcação. */
export interface CartItem {
  readonly id: string;
  readonly name: string;
  readonly durationMinutes: number;
  readonly priceType: 'fixed' | 'from' | 'range' | 'on_request';
  readonly priceMinMinor: number | null;
  readonly priceMaxMinor: number | null;
}

export interface CartLine<T extends CartItem = CartItem> {
  readonly item: T;
  readonly quantity: number;
}

/** O carrinho vem do endereço da página: recarregar e voltar não perdem a escolha. */
export function quantitiesFrom(param: string | undefined): Quantities {
  const lines = param ? parseCartParam(param) : null;
  return Object.fromEntries((lines ?? []).map((line) => [line.itemId, line.quantity]));
}

/** Na ordem da lista; o que saiu do catálogo é ignorado. */
export const linesOf = <T extends CartItem>(
  items: readonly T[],
  quantities: Quantities,
): CartLine<T>[] =>
  items.flatMap((item) => {
    const quantity = Math.min(quantities[item.id] ?? 0, CART_MAX_QUANTITY);
    return quantity > 0 ? [{ item, quantity }] : [];
  });

export const toInput = (lines: readonly CartLine[]): CartLineInput[] =>
  lines.map(({ item, quantity }) => ({ itemId: item.id, quantity }));

export const summaryOf = (lines: readonly CartLine[]) =>
  summarizeCart(lines.map(({ item, quantity }) => ({ ...item, quantity })));

export function totalLabel(lines: readonly CartLine[]): string {
  const summary = summaryOf(lines);
  return summary.priceType === 'on_request' ? 'a combinar' : formatPrice(summary);
}

export const countLabel = (lines: readonly CartLine[]) => {
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  return `${String(count)} ${count === 1 ? 'item' : 'itens'}`;
};

/** Produto sem preço fixo e nada com horário: só dá para combinar direto (FR-ORDER-002). */
export const needsWhatsapp = (lines: readonly CartLine[]) =>
  lines.every((line) => line.item.durationMinutes === 0) &&
  lines.some((line) => line.item.priceType !== 'fixed');

/** Acima disto alguns aparelhos cortam o texto do `wa.me`. */
const URL_LIMIT = 1800;

/** Texto do carrinho (FR-ORDER-009). Abrir o WhatsApp não registra pedido nenhum. */
export function whatsappHref(
  whatsappUrl: string,
  businessName: string,
  lines: readonly CartLine[],
): string {
  const message = [
    `Olá! Montei este pedido no perfil de ${businessName} na Bora Marca:`,
    ...lines.map(
      ({ item, quantity }) => `- ${String(quantity)}x ${item.name}: ${formatPrice(item)}`,
    ),
    'Podemos combinar valor final e prazo?',
  ].join('\n');
  const url = `${whatsappUrl}?text=${encodeURIComponent(message)}`;
  return url.length <= URL_LIMIT ? url : whatsappUrl;
}
