import type { CreateOrder, Shop, ShopItem } from '@bora-marca/contracts';

import { formatPrice } from '../../lib/price';

export interface CartLine {
  readonly item: ShopItem;
  readonly quantity: number;
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatAmount = (minor: number) => money.format(minor / 100);

/** Nulo quando o preço não é fixo: esse item fica “a confirmar”. */
export function lineTotal(line: CartLine): number | null {
  const { priceType, priceMinMinor } = line.item;
  if (priceType !== 'fixed' || priceMinMinor === null) return null;
  return line.quantity * priceMinMinor;
}

/** Total do pedido interno; nulo se algum item não tiver preço fixo. */
export function orderTotal(lines: readonly CartLine[]): number | null {
  let total = 0;
  for (const line of lines) {
    const value = lineTotal(line);
    if (value === null) return null;
    total += value;
  }
  return lines.length > 0 ? total : null;
}

export interface MessageDetails {
  readonly fulfillment: 'pickup' | 'delivery';
  readonly district: string;
  readonly notes: string;
}

/** Texto do carrinho (FR-ORDER-009). Abrir o WhatsApp não registra pedido nenhum. */
export function whatsappMessage(
  shop: Pick<Shop, 'businessName'>,
  lines: readonly CartLine[],
  details: MessageDetails,
): string {
  const items = lines.map((line) => {
    const total = lineTotal(line);
    const price =
      total === null ? `valor a confirmar (${formatPrice(line.item)})` : formatAmount(total);
    return `- ${String(line.quantity)}x ${line.item.name}: ${price}`;
  });
  return [
    `Olá! Montei este pedido no perfil de ${shop.businessName} na Bora Marca:`,
    ...items,
    details.fulfillment === 'pickup'
      ? 'Vou retirar no local.'
      : `Preciso de entrega no bairro ${details.district.trim()}.`,
    ...(details.notes.trim() ? [`Observações: ${details.notes.trim()}`] : []),
    'Pode confirmar disponibilidade, valor final e prazo?',
  ].join('\n');
}

export const toCreateOrder = (
  businessSlug: string,
  lines: readonly CartLine[],
  details: Pick<CreateOrder, 'requestedAt' | 'paymentMethod' | 'notes'>,
): CreateOrder => ({
  businessSlug,
  items: lines.map((line) => ({ itemId: line.item.id, quantity: line.quantity })),
  expectedTotalMinor: orderTotal(lines) ?? 0,
  ...details,
});
