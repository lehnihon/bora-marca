import type { ManagedStaff } from '@bora-marca/contracts';
import Link from 'next/link';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { BackLink } from './BackLink';

export function StaffScreen({
  businessId,
  staff,
}: {
  readonly businessId: string;
  readonly staff: readonly ManagedStaff[];
}) {
  const base = `${routes.business}/${businessId}`;
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={base}>Voltar ao negócio</BackLink>
      <PageHeading
        title="Equipe"
        lead="Quem atende com horário marcado. Se você trabalha sozinho, cadastre só você."
      />
      {staff.length > 0 ? (
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {staff.map((member) => (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-x-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold break-words text-ink">{member.displayName}</p>
                <p className="text-ink-secondary">
                  {member.serviceIds.length === 1
                    ? '1 serviço'
                    : `${String(member.serviceIds.length)} serviços`}
                  {member.isSelf ? ' · Você' : null}
                  {member.isActive ? null : ' · Fora da agenda'}
                </p>
              </div>
              <Link
                href={`${base}/staff/${member.id}`}
                aria-label={`Editar ${member.displayName}`}
                className="inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
              >
                Editar
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div>
        <ButtonLink href={`${base}/staff/new`}>Adicionar profissional</ButtonLink>
      </div>
    </div>
  );
}
