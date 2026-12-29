'use client';

import { type BusinessProfile, formatCartParam } from '@bora-marca/contracts';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { linesOf, type Quantities, quantitiesFrom, toInput } from '../../lib/cart';
import { CartBar } from '../booking/CartBar';
import { ItemList } from '../booking/ItemList';

/** Os itens do negócio e, para quem contrata, o carrinho que leva a dia e hora. */
export function ProfileItems({
  profile,
  hire,
  consultHref,
  chosen,
}: {
  readonly profile: BusinessProfile;
  readonly hire: boolean;
  /** Ausente quando não há como consultar (visitante ou sem WhatsApp). */
  readonly consultHref?: string | undefined;
  readonly chosen?: string | undefined;
}) {
  const [quantities, setQuantities] = useState<Quantities>(() => quantitiesFrom(chosen));
  const canAdd = (item: BusinessProfile['items'][number]) =>
    hire && (item.action === 'order' || (item.action === 'book' && profile.acceptsBooking));
  const lines = linesOf(profile.items.filter(canAdd), quantities);
  const cart = formatCartParam(toInput(lines));

  useEffect(() => {
    if (!hire) return;
    const url = new URL(window.location.href);
    if (cart) url.searchParams.set('items', cart);
    else url.searchParams.delete('items');
    window.history.replaceState(window.history.state, '', url);
  }, [cart, hire]);

  const href = consultHref;
  return (
    <div className="flex flex-col gap-3">
      <ItemList
        items={profile.items.map((item) => ({
          ...item,
          photos: item.photoUrls.map((url, index) => ({
            url,
            alt: item.photoAlts[index] ?? `Foto ${String(index + 1)} de ${item.name}`,
          })),
        }))}
        quantities={quantities}
        canAdd={canAdd}
        onChange={(itemId, quantity) => {
          setQuantities((current) => ({ ...current, [itemId]: quantity }));
        }}
        aside={
          href
            ? (item) =>
                item.priceType === 'fixed' ? null : (
                  <Link
                    href={`${href}?item=${encodeURIComponent(item.name)}`}
                    aria-label={`Consultar preço de ${item.name}`}
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-primary"
                  >
                    Consultar preço
                  </Link>
                )
            : undefined
        }
      />
      {lines.length > 0 ? (
        <CartBar lines={lines}>
          <Link
            href={`/profiles/${profile.slug}/book?items=${cart}`}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Escolher dia e hora
          </Link>
        </CartBar>
      ) : null}
    </div>
  );
}
