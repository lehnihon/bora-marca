import type { PublicPromotion } from '@bora-marca/contracts';
import Link from 'next/link';

import { BusinessMark } from '../../components/BusinessMark';

/** Faixa que desliza; negócio pago e gratuito aparecem igual, na mesma ordem da vitrine. */
export function PromotionBanner({ items }: { readonly items: readonly PublicPromotion[] }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:scroll-px-0 sm:px-0">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex w-[88%] shrink-0 snap-start items-center gap-3 rounded-lg bg-brand-primary p-4 text-inverse sm:w-[calc(50%-0.375rem)]"
        >
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <p className="text-sm font-bold text-brand-accent">Promoção</p>
            <p className="font-brand text-xl font-semibold break-words">{item.title}</p>
            <p className="text-sm break-words">
              {item.businessName} · {item.categoryName} · {item.cityName}
            </p>
            <Link
              href={`/promotions/${item.id}`}
              aria-label={`Ver promoção: ${item.title}`}
              className="mt-2 inline-flex min-h-11 items-center rounded-md bg-action-accent px-4 font-semibold text-ink hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inverse"
            >
              Ver promoção
            </Link>
          </div>
          <BusinessMark
            name={item.businessName}
            url={item.logoUrl}
            className="size-20 rounded-lg bg-raised text-xl"
          />
        </li>
      ))}
    </ul>
  );
}
