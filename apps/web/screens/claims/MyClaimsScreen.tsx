import type { Claim } from '@bora-marca/contracts';
import Link from 'next/link';

import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { statusLabels } from './claim-forms';

export function MyClaimsScreen({ claims }: { readonly claims: readonly Claim[] }) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title="Minhas reivindicações" />
      {claims.length === 0 ? (
        <p className="text-ink-secondary">
          Você ainda não reivindicou nenhum perfil. Encontre o seu negócio na busca.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border-subtle">
          {claims.map((claim) => (
            <li key={claim.id} className="py-3">
              <Link
                href={`${routes.claims}/${claim.id}`}
                className="font-semibold text-brand-primary underline"
              >
                {claim.businessName}
              </Link>
              <p className="text-ink-secondary">{statusLabels[claim.status]}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
