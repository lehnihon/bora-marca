import type { ReactNode } from 'react';

export function PageHeading({
  title,
  lead,
  id,
}: {
  readonly title: string;
  readonly lead?: ReactNode;
  readonly id?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h1 id={id} className="font-brand text-2xl font-bold text-ink sm:text-3xl">
        {title}
      </h1>
      {lead ? <p className="max-w-prose text-lg text-ink-secondary">{lead}</p> : null}
    </div>
  );
}
