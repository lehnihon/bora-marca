'use client';

import { useEffect, useRef } from 'react';

import { fieldId } from './form-context';

export interface SummaryItem {
  readonly name?: string;
  readonly label?: string | undefined;
  readonly message: string;
}

/**
 * Resumo de erros (DESIGN_SYSTEM §7.2): recebe foco após envio com erro, lista cada problema
 * e leva ao campo correspondente. Erros globais aparecem sem link.
 */
export function ErrorSummary({
  items,
  focusKey,
}: {
  readonly items: readonly SummaryItem[];
  readonly focusKey: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hasItems = items.length > 0;
  useEffect(() => {
    if (focusKey > 0 && hasItems) ref.current?.focus();
  }, [focusKey, hasItems]);

  if (!hasItems) return null;
  // Só erros globais (rede, sessão, limite): nada a corrigir nos campos.
  const fieldCount = items.filter((item) => item.name).length;
  const title =
    fieldCount === 0
      ? 'Não foi possível enviar'
      : fieldCount === 1
        ? 'Há 1 problema para corrigir'
        : `Há ${String(fieldCount)} problemas para corrigir`;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="form-error-summary-title"
      className="rounded-md border-2 border-error bg-error-surface p-4 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <h2 id="form-error-summary-title" className="font-brand text-lg font-semibold text-error">
        {title}
      </h2>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        {items.map((item) => (
          <li key={`${item.name ?? 'global'}:${item.message}`}>
            {item.name ? (
              <a
                href={`#${fieldId(item.name)}`}
                className="font-semibold text-ink underline underline-offset-2"
                onClick={(event) => {
                  const target = document.getElementById(fieldId(item.name ?? ''));
                  if (target) {
                    event.preventDefault();
                    target.focus();
                  }
                }}
              >
                {item.label ? `${item.label}: ` : ''}
                {item.message}
              </a>
            ) : (
              item.message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
