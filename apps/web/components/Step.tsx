'use client';

import { type ReactNode, useEffect, useRef } from 'react';

/** Uma etapa de um fluxo: onde se está, o que já foi escolhido e como voltar. */
export function Step({
  current,
  total,
  title,
  summary = [],
  back,
  children,
}: {
  readonly current: number;
  readonly total: number;
  readonly title: string;
  readonly summary?: readonly string[];
  readonly back?: ReactNode;
  readonly children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(current);
  // Ao trocar de etapa o foco vai ao título; ao abrir a página, fica onde está.
  useEffect(() => {
    if (shown.current !== current) heading.current?.focus();
    shown.current = current;
  }, [current]);
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-secondary">
            Etapa {current} de {total}
          </p>
          {back}
        </div>
        <h2 ref={heading} tabIndex={-1} className="font-brand text-xl font-semibold text-ink">
          {title}
        </h2>
        {summary.length > 0 ? <p className="text-ink">{summary.join(' · ')}</p> : null}
      </div>
      {children}
    </section>
  );
}
