'use client';

import { type ReactNode, useEffect, useRef } from 'react';

import { cn } from '../lib/cn';

/** Números ligados por um traço: cheios os já alcançados, o atual com anel, os próximos vazados. */
function StepNumbers({ current, total }: { readonly current: number; readonly total: number }) {
  return (
    <p className="flex items-center justify-center">
      <span className="sr-only">
        Etapa {current} de {total}
      </span>
      {Array.from({ length: total }, (_, index) => index + 1).map((step) => (
        <span key={step} aria-hidden="true" className="flex items-center">
          {step > 1 ? (
            <span
              className={cn(
                'h-0.5 w-4 sm:w-8',
                step <= current ? 'bg-brand-primary' : 'bg-border-strong',
              )}
            />
          ) : null}
          <span
            className={cn(
              'relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums',
              step <= current
                ? 'border-brand-primary bg-brand-primary text-inverse'
                : 'border-border-strong text-ink-secondary',
              step === current && 'ring-2 ring-brand-primary ring-offset-2 ring-offset-canvas',
            )}
          >
            {step}
          </span>
        </span>
      ))}
    </p>
  );
}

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
      <div className="flex flex-col gap-2">
        {/* As colunas laterais iguais mantêm os números no centro, com ou sem o voltar. */}
        <div className="grid min-h-11 grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2">
          <div>{back}</div>
          <StepNumbers current={current} total={total} />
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
