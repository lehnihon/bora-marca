'use client';

import { useSyncExternalStore } from 'react';

import { cn } from '../lib/cn';
import { toast } from '../lib/toast';

/** Onde os avisos aparecem; a região viva fica sempre montada para o leitor de tela anunciar. */
export function Toaster() {
  const items = useSyncExternalStore(toast.subscribe, toast.snapshot, toast.snapshot);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col gap-2 md:top-auto md:right-6 md:bottom-6 md:left-auto md:w-96"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role={item.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-md border-l-4 p-3 text-sm text-ink shadow-md',
            {
              error: 'border-error bg-error-surface',
              success: 'border-success bg-success-surface',
              info: 'border-info bg-info-surface',
            }[item.tone],
          )}
        >
          <p className="min-w-0 flex-1 py-1 font-semibold break-words">
            <span className="sr-only">
              {{ error: 'Erro: ', success: 'Sucesso: ', info: 'Aviso: ' }[item.tone]}
            </span>
            {item.message}
          </p>
          {item.action ? (
            <button
              type="button"
              onClick={() => {
                toast.dismiss(item.id);
                item.action?.run();
              }}
              className="min-h-8 shrink-0 rounded-sm px-2 font-semibold text-brand-primary underline focus-visible:outline-2 focus-visible:outline-focus"
            >
              {item.action.label}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              toast.dismiss(item.id);
            }}
            className="min-h-8 shrink-0 rounded-sm px-2 font-semibold underline focus-visible:outline-2 focus-visible:outline-focus"
          >
            Fechar
          </button>
        </div>
      ))}
    </div>
  );
}
