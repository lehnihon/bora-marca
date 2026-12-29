import type { PublicPromotion } from '@bora-marca/contracts';
import Link from 'next/link';

import { BusinessMark } from '../../components/BusinessMark';

const until = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

function Picture({
  item,
  className,
}: {
  readonly item: PublicPromotion;
  readonly className: string;
}) {
  return item.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.imageUrl} alt="" className={`w-full object-cover ${className}`} />
  ) : (
    <span className={`flex w-full items-center justify-center bg-subtle ${className}`}>
      <BusinessMark name={item.businessName} url={item.logoUrl} />
    </span>
  );
}

/**
 * A primeira promoção em destaque e as outras em miniaturas coladas, que deslizam. Negócio pago e gratuito
 * aparecem igual, na ordem da vitrine.
 */
export function PromotionBanner({ items }: { readonly items: readonly PublicPromotion[] }) {
  const [first, ...others] = items;
  if (!first) return null;
  return (
    <section aria-labelledby="promotions-title" className="flex min-w-0 flex-col">
      <h2 id="promotions-title" className="sr-only">
        Promoções
      </h2>
      <Link
        href={`/promotions/${first.id}`}
        className="block text-inverse hover:no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <Picture item={first} className="aspect-video max-h-80" />
        <span className="flex flex-col gap-1 bg-brand-primary px-4 py-3">
          <span className="text-sm font-bold text-brand-accent">Promoção</span>
          <span className="font-brand text-xl font-semibold break-words">{first.title}</span>
          <span className="text-sm break-words">
            {first.businessName} · até {until.format(new Date(first.endsAt))}
          </span>
        </span>
      </Link>
      {others.length > 0 ? (
        <ul className="flex snap-x snap-mandatory overflow-x-auto bg-raised">
          {others.map((item) => (
            <li
              key={item.id}
              className="w-2/5 shrink-0 snap-start border-r border-b border-border-subtle sm:w-1/4"
            >
              <Link
                href={`/promotions/${item.id}`}
                aria-label={`Promoção: ${item.title}, ${item.businessName}`}
                className="flex h-full flex-col text-ink hover:bg-subtle hover:no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
              >
                <Picture item={item} className="h-24" />
                <span className="p-2">
                  <span className="line-clamp-2 text-sm font-semibold break-words">
                    {item.title}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
