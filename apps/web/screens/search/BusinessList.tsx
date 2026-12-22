import type { BusinessSummary, DistanceBucket, ServiceHighlight } from '@bora-marca/contracts';

import Link from 'next/link';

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

/** Lista simples, sem cards clicáveis: cada ação tem o próprio link. */
export function BusinessList({ items }: { readonly items: readonly BusinessSummary[] }) {
  return (
    <ul className="divide-y divide-border-subtle border-y border-border-subtle">
      {items.map((business) => (
        <li key={business.id} className="flex flex-col gap-1 py-4">
          {business.logoUrl ? (
            // URL assinada e curta: não passa pelo otimizador. O nome vem logo abaixo.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={business.logoUrl}
              alt=""
              width={56}
              height={56}
              className="size-14 rounded-md object-cover"
            />
          ) : null}
          <h3 className="font-brand text-lg font-semibold break-words text-ink">{business.name}</h3>
          {business.verified ? <p className="text-ink-secondary">Cadastro verificado</p> : null}
          {business.professional ? (
            <p className="text-ink-secondary">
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
                className="text-brand-primary underline"
              >
                Ver origem
              </Link>
            </p>
          ) : business.services.length + business.products.length === 0 ? (
            <p className="text-ink-secondary">Atende sob consulta</p>
          ) : null}
          {business.distanceBucket ? (
            <p className="text-ink-secondary">
              Distância aproximada: {DISTANCE[business.distanceBucket]}
            </p>
          ) : null}
          {!business.unclaimed ? (
            <Link
              href={`/profiles/${business.slug}`}
              aria-label={`Ver perfil de ${business.name}`}
              className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
            >
              Ver perfil
            </Link>
          ) : null}
          {!business.unclaimed ? (
            <Link
              href={`/profiles/${business.slug}/quote`}
              aria-label={`Pedir orçamento a ${business.name}`}
              className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
            >
              Pedir orçamento
            </Link>
          ) : null}
          {!business.unclaimed && business.products.length > 0 ? (
            <Link
              href={`/profiles/${business.slug}/order`}
              aria-label={`Montar pedido em ${business.name}`}
              className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
            >
              Montar pedido
            </Link>
          ) : null}
          {!business.unclaimed && business.services.length > 0 ? (
            <Link
              href={`/profiles/${business.slug}/book`}
              aria-label={`Agendar horário com ${business.name}`}
              className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
            >
              Agendar horário
            </Link>
          ) : null}
          {!business.unclaimed ? (
            <Link
              href={`/profiles/${business.slug}/reviews`}
              aria-label={`Ver avaliações de ${business.name}`}
              className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
            >
              Avaliações
            </Link>
          ) : null}
          {business.hasWhatsapp ? (
            <Link
              href={`/profiles/${business.slug}/contact`}
              aria-label={`Falar no WhatsApp com ${business.name}`}
              className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
            >
              Falar no WhatsApp
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
