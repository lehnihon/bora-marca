import type { ReactNode } from 'react';

export function PageHeading({
  title,
  lead,
  id,
  city,
}: {
  /** Cidade à direita do título, nas telas das abas. */
  readonly city?: string | undefined;
  readonly title: string;
  readonly lead?: ReactNode;
  readonly id?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h1 id={id} className="font-brand text-2xl font-bold text-ink sm:text-3xl">
          {title}
        </h1>
        {city ? <p className="text-sm font-semibold text-ink-secondary">{city}</p> : null}
      </div>
      {lead ? <p className="max-w-prose text-lg text-ink-secondary">{lead}</p> : null}
    </div>
  );
}
