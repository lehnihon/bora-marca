import type { CreateOrder, Shop, ShopProduct } from '@bora-marca/contracts';

import { formatPrice } from '../../lib/price';

export interface CartLine {
  readonly product: ShopProduct;
  readonly quantity: number;
  readonly optionIds: readonly string[];
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatAmount = (minor: number) => money.format(minor / 100);

const chosen = (line: CartLine) =>
  line.product.optionGroups
    .flatMap((group) => group.options)
    .filter((option) => line.optionIds.includes(option.id));

/** Nulo quando o preço não é fixo: esse item fica “a confirmar”. */
export function lineTotal(line: CartLine): number | null {
  const { priceType, priceMinMinor } = line.product;
  if (priceType !== 'fixed' || priceMinMinor === null) return null;
  const extras = chosen(line).reduce((sum, option) => sum + option.additionalPriceMinor, 0);
  return line.quantity * (priceMinMinor + extras);
}

export const optionNames = (line: CartLine) => chosen(line).map((option) => option.name);

/** Total do pedido interno; nulo se algum item não puder ser pedido para retirada pela plataforma. */
export function orderTotal(lines: readonly CartLine[]): number | null {
  let total = 0;
  for (const line of lines) {
    const value = lineTotal(line);
    if (value === null || line.product.fulfillmentMode === 'delivery') return null;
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
    const options = optionNames(line);
    const total = lineTotal(line);
    const price =
      total === null ? `valor a confirmar (${formatPrice(line.product)})` : formatAmount(total);
    return `- ${String(line.quantity)}x ${line.product.name}${options.length ? ` (${options.join(', ')})` : ''}: ${price}`;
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
  items: lines.map((line) => ({
    productId: line.product.id,
    quantity: line.quantity,
    optionIds: [...line.optionIds],
  })),
  expectedTotalMinor: orderTotal(lines) ?? 0,
  ...details,
});
