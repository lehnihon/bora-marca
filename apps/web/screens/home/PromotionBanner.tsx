import type { PublicPromotion } from '@bora-marca/contracts';
import Link from 'next/link';

import { BusinessMark } from '../../components/BusinessMark';

const until = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

function Picture({ item }: { readonly item: PublicPromotion }) {
  return item.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
  ) : (
    // O logo fica no alto para o texto, na base, não passar por cima dele.
    <span className="absolute inset-0 flex items-start justify-center bg-subtle pt-3">
      <BusinessMark name={item.businessName} url={item.logoUrl} />
    </span>
  );
}

/** Máscara sólida: mantém o texto branco legível sobre qualquer foto (docs/BRAND.md). */
function Shade() {
  return <span aria-hidden="true" className="absolute inset-0 bg-ink/65" />;
}

const LINK =
  'relative block overflow-hidden text-inverse hover:no-underline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-inverse';

/**
 * A primeira promoção em um banner grande e as outras em banners menores colados, que deslizam, com o texto
 * sobre a imagem. Negócio pago e gratuito aparecem igual, na ordem da vitrine.
 */
export function PromotionBanner({ items }: { readonly items: readonly PublicPromotion[] }) {
  const [first, ...others] = items;
  if (!first) return null;
  return (
    <section aria-labelledby="promotions-title" className="flex min-w-0 flex-col">
      <h2 id="promotions-title" className="sr-only">
        Promoções
      </h2>
      <Link href={`/promotions/${first.id}`} className={`${LINK} aspect-video max-h-80 min-h-52`}>
        <Picture item={first} />
        <Shade />
        <span className="absolute inset-0 flex flex-col items-start justify-end gap-1 p-4 md:p-6">
          <span className="rounded-sm bg-action-accent px-2 text-xs font-bold text-ink">
            Promoção
          </span>
          <span className="line-clamp-2 font-brand text-xl font-semibold break-words sm:text-2xl">
            {first.title}
          </span>
          <span className="line-clamp-2 text-sm break-words">{first.description}</span>
          <span className="text-sm font-semibold break-words">
            {first.businessName} · até {until.format(new Date(first.endsAt))}
          </span>
        </span>
      </Link>
      {others.length > 0 ? (
        <ul className="flex snap-x snap-mandatory gap-px overflow-x-auto pt-px">
          {others.map((item) => (
            <li key={item.id} className="w-2/5 shrink-0 grow snap-start sm:w-1/4">
              <Link
                href={`/promotions/${item.id}`}
                aria-label={`Promoção: ${item.title}, ${item.businessName}`}
                className={`${LINK} h-28`}
              >
                <Picture item={item} />
                <Shade />
                <span className="absolute inset-0 flex items-end p-2">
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
