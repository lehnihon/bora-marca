'use client';

import type { Shop } from '@bora-marca/contracts';
import { useState } from 'react';

import { PageHeading } from '../../components/PageHeading';
import { formatPrice } from '../../lib/price';
import { AddProductForm } from './AddProductForm';
import { type CartLine, formatAmount, lineTotal, optionNames, orderTotal } from './cart';
import { CheckoutForm, WhatsappForm } from './CartForms';

const heading = 'font-brand text-lg font-semibold text-ink';

export function ShopScreen({ shop }: { readonly shop: Shop }) {
  const [lines, setLines] = useState<readonly (CartLine & { key: number })[]>([]);
  const [next, setNext] = useState(1);
  const total = orderTotal(lines);

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <PageHeading
        title={`Produtos de ${shop.businessName}`}
        lead="O carrinho vale só para este negócio e não fica salvo se você sair da página."
      />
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
                setLines([...lines, { key: next, product, quantity, optionIds }]);
                setNext(next + 1);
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
                  className="min-h-11 text-brand-blue underline"
                  onClick={() => {
                    setLines(lines.filter((item) => item.key !== line.key));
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
