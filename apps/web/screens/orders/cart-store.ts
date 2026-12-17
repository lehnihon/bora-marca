import { useSyncExternalStore } from 'react';

import type { CartLine } from './cart';

export type StoredLine = CartLine & { readonly key: number };

export interface StoredCart {
  readonly businessSlug: string;
  readonly businessName: string;
  readonly lines: readonly StoredLine[];
}

export interface CartShop {
  readonly businessSlug: string;
  readonly businessName: string;
}

export type AddResult =
  | { readonly status: 'added' }
  /** Já há itens de outro fornecedor: nada muda até a pessoa decidir (ORDER-01). */
  | { readonly status: 'needs_decision'; readonly current: StoredCart };

/**
 * Carrinho de um único fornecedor, só em memória: sobrevive à navegação dentro do app, mas não a recarregar a página, e
 * nunca vai a storage do navegador nem à API (não há carrinho persistente, ORDER-01). Abrir o WhatsApp ou registrar
 * o pedido são ações separadas.
 */
let cart: StoredCart | null = null;
let nextKey = 1;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

export const getCart = () => cart;

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useCart = () => useSyncExternalStore(subscribeCart, getCart, () => null);

const append = (shop: CartShop, lines: readonly StoredLine[], line: CartLine): StoredCart => ({
  businessSlug: shop.businessSlug,
  businessName: shop.businessName,
  lines: [...lines, { ...line, key: nextKey++ }],
});

export function addToCart(shop: CartShop, line: CartLine): AddResult {
  if (cart && cart.businessSlug !== shop.businessSlug && cart.lines.length > 0) {
    return { status: 'needs_decision', current: cart };
  }
  cart = append(shop, cart?.businessSlug === shop.businessSlug ? cart.lines : [], line);
  emit();
  return { status: 'added' };
}

/** Decisão explícita de trocar de fornecedor: o carrinho anterior é descartado e o item novo entra. */
export function replaceCart(shop: CartShop, line: CartLine) {
  cart = append(shop, [], line);
  emit();
}

export function removeFromCart(key: number) {
  if (!cart) return;
  const lines = cart.lines.filter((item) => item.key !== key);
  cart = lines.length > 0 ? { ...cart, lines } : null;
  emit();
}

export function clearCart() {
  if (cart === null) return;
  cart = null;
  emit();
}
