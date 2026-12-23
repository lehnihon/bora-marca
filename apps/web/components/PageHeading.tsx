import type { ReactNode } from 'react';

import { AlertBell } from './AlertBell';

export function PageHeading({
  title,
  lead,
  id,
  bell = false,
}: {
  /** Sino de alertas à direita do título, nas telas das abas (no computador ele fica no topo). */
  readonly bell?: boolean | undefined;
  readonly title: string;
  readonly lead?: ReactNode;
  readonly id?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h1 id={id} className="font-brand text-2xl font-bold text-ink sm:text-3xl">
          {title}
        </h1>
        {bell ? (
          <span className="md:hidden">
            <AlertBell />
          </span>
        ) : null}
      </div>
      {lead ? <p className="max-w-prose text-lg text-ink-secondary">{lead}</p> : null}
    </div>
  );
}
