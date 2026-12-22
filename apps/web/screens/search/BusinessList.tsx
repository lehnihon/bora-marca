import type { BusinessSummary, DistanceBucket, ServiceHighlight } from '@bora-marca/contracts';

import Link from 'next/link';

import { BusinessMark } from '../../components/BusinessMark';
import { FavoriteButton } from '../../components/FavoriteButton';

import { formatPrice } from '../../lib/price';

const DISTANCE: Record<DistanceBucket, string> = {
  under_1km: 'menos de 1 km',
  '1_to_2km': 'de 1 a 2 km',
  '2_to_5km': 'de 2 a 5 km',
  '5_to_10km': 'de 5 a 10 km',
  '10_to_20km': 'de 10 a 20 km',
  over_20km: 'mais de 20 km',
};

function Highlights({
  label,
  items,
}: {
  readonly label: string;
  readonly items: readonly ServiceHighlight[];
}) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className="text-ink">
      {items.map((item) => (
        <li key={item.name} className="break-words">
          {item.name}: {formatPrice(item)}
          {item.priceNote ? ` (${item.priceNote})` : null}
        </li>
      ))}
    </ul>
  );
}

const tool =
  'inline-flex min-h-11 flex-1 items-center justify-center rounded-md border px-3 font-semibold whitespace-nowrap no-underline hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:flex-none';
const plain = `${tool} border-border-subtle bg-raised text-ink hover:bg-subtle`;

/** Cada cartão mostra só as ferramentas que o negócio usa (FR-CATALOG-014). */
export function BusinessList({
  items,
  favorites = [],
}: {
  readonly items: readonly BusinessSummary[];
  readonly favorites?: readonly string[];
}) {
  return (
    <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
      {items.map((business) => (
        <li key={business.id} className="flex flex-col gap-2 border-b border-border-subtle py-4">
          <div className="flex items-start gap-3">
            <BusinessMark name={business.name} url={business.logoUrl} />
            <div className="min-w-0 flex-1">
              <h3 className="font-brand text-lg font-semibold break-words text-ink">
                {business.unclaimed ? (
                  business.name
                ) : (
                  <Link href={`/profiles/${business.slug}`} className="text-ink">
                    {business.name}
                  </Link>
                )}
              </h3>
              {business.verified ? (
                <p className="text-sm text-ink-secondary">Cadastro verificado</p>
              ) : null}
              {business.distanceBucket ? (
                <p className="text-sm text-ink-secondary">
                  Distância aproximada: {DISTANCE[business.distanceBucket]}
                </p>
              ) : null}
            </div>
            {business.unclaimed ? null : (
              <FavoriteButton
                businessId={business.id}
                name={business.name}
                initial={favorites.includes(business.id)}
              />
            )}
          </div>
          {business.professional ? (
            <p className="text-sm text-ink-secondary">
              Destaque do plano Profissional Plus: pesa 25% a mais na busca. Não é verificação.
            </p>
          ) : null}
          {business.description ? (
            <p className="max-w-prose break-words text-ink-secondary">{business.description}</p>
          ) : null}
          <Highlights label={`Serviços de ${business.name}`} items={business.services} />
          <Highlights label={`Produtos de ${business.name}`} items={business.products} />
          {business.unclaimed ? (
            <p className="text-ink-secondary">
              Perfil não verificado ·{' '}
              <Link
                href={`/profiles/${business.slug}`}
                aria-label={`Ver origem de ${business.name}`}
                className="font-semibold text-brand-primary"
              >
                Ver origem
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {business.bookable ? (
                <Link
                  href={`/profiles/${business.slug}/book`}
                  aria-label={`Marcar horário com ${business.name}`}
                  className={`${tool} border-brand-primary bg-action-primary text-inverse hover:bg-ink`}
                >
                  Marcar
                </Link>
              ) : null}
              {business.services.length + business.products.length > 0 ? (
                <Link
                  href={`/profiles/${business.slug}`}
                  aria-label={`Ver catálogo de ${business.name}`}
                  className={plain}
                >
                  Ver catálogo
                </Link>
              ) : null}
              {business.hasWhatsapp ? (
                <Link
                  href={`/profiles/${business.slug}/contact`}
                  aria-label={`Falar no WhatsApp com ${business.name}`}
                  className={plain}
                >
                  WhatsApp
                </Link>
              ) : null}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
