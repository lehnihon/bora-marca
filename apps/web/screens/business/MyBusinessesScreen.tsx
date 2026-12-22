import type { ManagedBusinessSummary } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';

export function MyBusinessesScreen({
  businesses,
}: {
  readonly businesses: readonly ManagedBusinessSummary[];
}) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title="Meus negócios" />
      <ul className="divide-y divide-border-subtle border-y border-border-subtle">
        {businesses.map((business) => (
          <li
            key={business.id}
            className="flex flex-wrap items-center justify-between gap-x-4 py-3"
          >
            <span className="min-w-0 font-semibold break-words text-ink">{business.name}</span>
            <Link
              href={`${routes.business}/${business.id}`}
              className="inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
              aria-label={`Editar ${business.name}`}
            >
              Editar
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
