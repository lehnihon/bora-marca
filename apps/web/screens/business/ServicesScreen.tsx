import type { ManagedService } from '@bora-marca/contracts';
import Link from 'next/link';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { BackLink } from './BackLink';

export function ServicesScreen({
  businessId,
  services,
}: {
  readonly businessId: string;
  readonly services: readonly ManagedService[];
}) {
  const base = `${routes.business}/${businessId}`;
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={base}>Voltar ao negócio</BackLink>
      <PageHeading
        title="Serviços e preços"
        lead="O catálogo é opcional. Sem serviços, seu negócio atende sob consulta."
      />
      {services.length > 0 ? (
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {services.map((service) => (
            <li
              key={service.id}
              className="flex flex-wrap items-center justify-between gap-x-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold break-words text-ink">{service.name}</p>
                <p className="text-ink-secondary">
                  {formatPrice(service)}
                  {service.status === 'draft' ? ' · Rascunho' : null}
                </p>
              </div>
              <Link
                href={`${base}/services/${service.id}`}
                aria-label={`Editar ${service.name}`}
                className="inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
              >
                Editar
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div>
        <ButtonLink href={`${base}/services/new`}>Adicionar serviço</ButtonLink>
      </div>
    </div>
  );
}
