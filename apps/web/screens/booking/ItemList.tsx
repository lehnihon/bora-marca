'use client';

import type { ReactNode } from 'react';

import { QuantityStepper } from '../../components/QuantityStepper';
import type { CartItem, Quantities } from '../../lib/cart';
import { formatPrice } from '../../lib/price';

export interface ListedItem extends CartItem {
  readonly description?: string | null;
  readonly priceNote?: string | null;
  readonly photos?: readonly { readonly url: string; readonly alt: string }[];
}

/** Uma linha por item: serviço ou produto, a escolha é a mesma. */
export function ItemList<T extends ListedItem>({
  items,
  quantities,
  onChange,
  canAdd = () => true,
  aside,
}: {
  readonly items: readonly T[];
  readonly quantities: Quantities;
  readonly onChange: (itemId: string, quantity: number) => void;
  /** Sem contador para o que não se pode contratar aqui. */
  readonly canAdd?: (item: T) => boolean;
  readonly aside?: ((item: T) => ReactNode) | undefined;
}) {
  return (
    <ul className="flex flex-col divide-y divide-border-subtle">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-3 py-4">
          {item.photos?.[0] ? <Photo {...item.photos[0]} className="size-20" /> : null}
          <span className="min-w-0 flex-1">
            <span className="block font-semibold break-words text-ink">{item.name}</span>
            {item.description ? (
              <span className="line-clamp-2 text-sm break-words text-ink-secondary">
                {item.description}
              </span>
            ) : null}
            <span className="block text-sm text-ink">
              {formatPrice(item)}
              {item.durationMinutes > 0 ? ` · ${String(item.durationMinutes)} min` : ''}
            </span>
            {item.priceNote ? (
              <span className="block text-sm break-words text-ink-secondary">{item.priceNote}</span>
            ) : null}
            {aside?.(item)}
            {item.photos && item.photos.length > 1 ? (
              <span className="mt-2 flex flex-wrap gap-2">
                {item.photos.slice(1).map((photo) => (
                  <Photo key={photo.url} {...photo} className="size-14" />
                ))}
              </span>
            ) : null}
          </span>
          {canAdd(item) ? (
            <QuantityStepper
              name={item.name}
              value={quantities[item.id] ?? 0}
              onChange={(value) => {
                onChange(item.id, value);
              }}
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Photo({
  url,
  alt,
  className,
}: {
  readonly url: string;
  readonly alt: string;
  readonly className: string;
}) {
  return (
    // URL assinada e curta: não passa pelo otimizador.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={`${className} shrink-0 rounded-md object-cover`}
    />
  );
}
