'use client';

import type { Shop } from '@bora-marca/contracts';
import Link from 'next/link';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { formatPrice } from '../../lib/price';
import { AddProductForm } from './AddProductForm';
import { type CartLine, formatAmount, lineTotal, optionNames, orderTotal } from './cart';
import { addToCart, removeFromCart, replaceCart, type StoredCart, useCart } from './cart-store';
import { CheckoutForm, WhatsappForm } from './CartForms';

const heading = 'font-brand text-lg font-semibold text-ink';

export function ShopScreen({ shop }: { readonly shop: Shop }) {
  const cart = useCart();
  const mine = cart?.businessSlug === shop.businessSlug;
  const lines = mine ? cart.lines : [];
  // Item que espera a decisão de trocar de fornecedor; nada entra no carrinho antes dela.
  const [pending, setPending] = useState<{ line: CartLine; current: StoredCart } | null>(null);
  const total = orderTotal(lines);

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <PageHeading
        title={`Produtos de ${shop.businessName}`}
        lead="O carrinho vale para um negócio por vez e some se você recarregar a página."
      />
      {cart && !mine && !pending ? (
        <Notice tone="info" title={`Seu carrinho é de ${cart.businessName}`}>
          Ao adicionar um item daqui, você escolhe entre manter aquele carrinho ou trocar.{' '}
          <Link
            href={`/profiles/${encodeURIComponent(cart.businessSlug)}/order`}
            className="font-semibold"
          >
            Voltar ao carrinho de {cart.businessName}
          </Link>
        </Notice>
      ) : null}
      {pending ? (
        <section aria-labelledby="swap-title" className="flex flex-col gap-3" role="alertdialog">
          <h2 id="swap-title" className={heading}>
            Trocar de negócio?
          </h2>
          <p>
            Seu carrinho tem {String(pending.current.lines.length)}{' '}
            {pending.current.lines.length === 1 ? 'item' : 'itens'} de{' '}
            {pending.current.businessName}. O carrinho vale para um negócio por vez: para adicionar
            este item de {shop.businessName}, o carrinho atual será esvaziado.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="min-h-11 rounded-md bg-brand-primary px-5 font-semibold text-white"
              onClick={() => {
                replaceCart(shop, pending.line);
                setPending(null);
              }}
            >
              Esvaziar e adicionar
            </button>
            <button
              type="button"
              className="min-h-11 rounded-md border-2 border-border-strong px-5 font-semibold text-ink"
              onClick={() => {
                setPending(null);
              }}
            >
              Manter o carrinho atual
            </button>
          </div>
        </section>
      ) : null}
      {shop.products.length === 0 ? <p>Este negócio não tem produtos publicados.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {shop.products.map((product) => (
          <li key={product.id} className="flex flex-col gap-2 py-5">
            <h2 className={`${heading} break-words`}>{product.name}</h2>
            {product.description ? (
              <p className="break-words text-ink-secondary">{product.description}</p>
            ) : null}
            <p className="text-ink">{formatPrice(product)}</p>
            {product.productKind === 'preorder' ? (
              <p className="text-sm text-ink-secondary">
                Sob encomenda: peça com pelo menos{' '}
                {String(Math.ceil(product.minimumLeadTimeMinutes / 60))} h de antecedência.
              </p>
            ) : null}
            <AddProductForm
              product={product}
              onAdd={(quantity, optionIds) => {
                const line = { product, quantity, optionIds };
                const result = addToCart(shop, line);
                if (result.status === 'needs_decision')
                  setPending({ line, current: result.current });
              }}
            />
          </li>
        ))}
      </ul>
      <section aria-labelledby="cart-title" className="flex flex-col gap-4">
        <h2 id="cart-title" className={heading}>
          Carrinho
        </h2>
        <p role="status">
          {lines.length === 0
            ? 'Nenhum item no carrinho.'
            : `${String(lines.length)} no carrinho${total === null ? ', com valor a confirmar' : `, total ${formatAmount(total)}`}.`}
        </p>
        <ul className="flex flex-col gap-3">
          {lines.map((line) => {
            const value = lineTotal(line);
            const options = optionNames(line);
            return (
              <li key={line.key} className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-words">
                  {String(line.quantity)}x {line.product.name}
                  {options.length ? ` (${options.join(', ')})` : ''}:{' '}
                  {value === null ? 'a confirmar' : formatAmount(value)}
                </span>
                <button
                  type="button"
                  aria-label={`Remover ${line.product.name}`}
                  className="min-h-11 text-brand-primary font-semibold"
                  onClick={() => {
                    removeFromCart(line.key);
                  }}
                >
                  Remover
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      {lines.length > 0 ? (
        <>
          <section aria-labelledby="whatsapp-title" className="flex flex-col gap-4">
            <h2 id="whatsapp-title" className={heading}>
              Finalizar pelo WhatsApp
            </h2>
            <WhatsappForm shop={shop} lines={lines} />
          </section>
          {total !== null && shop.canOrder ? (
            <section aria-labelledby="order-title" className="flex flex-col gap-4">
              <h2 id="order-title" className={heading}>
                Ou registre o pedido para retirada
              </h2>
              <CheckoutForm shop={shop} lines={lines} />
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
