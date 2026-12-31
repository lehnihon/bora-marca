'use client';

import type { ServiceRequest } from '@bora-marca/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { routes } from '../../lib/navigation';
import { OpportunitySheet, opportunityTitle } from '../requests/OpportunitySheet';

const day = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone }).format(
    new Date(iso),
  );

/** Os três pedidos abertos mais recentes; tocar em um já abre a proposta. */
export function RecentProposals({
  businessId,
  requests,
}: {
  readonly businessId: string;
  readonly requests: readonly ServiceRequest[];
}) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  if (requests.length === 0) return null;
  const selected = requests.find((item) => item.id === openId);
  const latest = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  return (
    <section aria-labelledby="recent-proposals" className="flex flex-col gap-2">
      <h2 id="recent-proposals" className="font-brand text-lg font-semibold text-ink">
        Últimas propostas
      </h2>
      <ul className="flex flex-col divide-y divide-border-subtle rounded-lg border border-border-subtle bg-raised">
        {latest.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setOpenId(item.id);
              }}
              className="press-row flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="min-w-0 break-words">
                {opportunityTitle(item)} · {day(item.createdAt, item.timezone)}
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>
      <Link
        href={`${routes.business}/${businessId}/opportunities`}
        className="inline-flex min-h-11 w-fit items-center font-semibold"
      >
        Ver todas as propostas
      </Link>
      {selected ? (
        <OpportunitySheet
          businessId={businessId}
          item={selected}
          onClose={() => {
            setOpenId(null);
          }}
          onSent={() => {
            setOpenId(null);
            router.refresh();
          }}
        />
      ) : null}
    </section>
  );
}
