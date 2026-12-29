'use client';

import { useState } from 'react';

import { cn } from '../lib/cn';

/** Compartilhamento do aparelho; onde não existe, copia o link. */
export function ShareButton({
  title,
  className,
}: {
  readonly title: string;
  readonly className?: string;
}) {
  const [status, setStatus] = useState('');

  async function share() {
    const url = window.location.origin + window.location.pathname;
    try {
      if (typeof navigator.share === 'function') await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setStatus('Link copiado');
      }
    } catch (error) {
      // Fechar a janela de compartilhar não é erro.
      if (!(error instanceof Error && error.name === 'AbortError')) {
        setStatus('Não foi possível compartilhar');
      }
    }
  }

  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        aria-label={`Compartilhar ${title}`}
        onClick={() => {
          void share();
        }}
        className={cn(
          'flex size-11 items-center justify-center rounded-full hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
          className,
        )}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current">
          <path
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 15V4m0 0L8 8m4-4l4 4M5 13v5a2 2 0 002 2h10a2 2 0 002-2v-5"
          />
        </svg>
      </button>
      <span role="status" className="rounded-sm bg-raised text-sm text-ink">
        {status}
      </span>
    </span>
  );
}
