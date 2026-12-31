import type { ServiceRequest } from '@bora-marca/contracts';
import Link from 'next/link';

import { LinkGroup } from '../../components/LinkGroup';
import { routes } from '../../lib/navigation';

const day = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone }).format(
    new Date(iso),
  );

/** Os três pedidos abertos mais recentes; sem nenhum, o bloco não aparece. */
export function RecentProposals({
  businessId,
  requests,
}: {
  readonly businessId: string;
  readonly requests: readonly ServiceRequest[];
}) {
  if (requests.length === 0) return null;
  const href = `${routes.business}/${businessId}/opportunities`;
  const latest = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  return (
    <div className="flex flex-col gap-1">
      <LinkGroup
        title="Últimas propostas"
        links={latest.map((item) => [
          `${item.categoryName} · ${item.district ?? item.customerName} · ${day(item.createdAt, item.timezone)}`,
          `${href}#${item.id}`,
        ])}
      />
      <Link href={href} className="inline-flex min-h-11 w-fit items-center font-semibold">
        Ver todas as propostas
      </Link>
    </div>
  );
}
