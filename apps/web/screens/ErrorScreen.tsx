'use client';

import { useEffect, useRef } from 'react';

/** Falha inesperada de rota: explica, mantém a navegação e oferece nova tentativa. */
export function ErrorScreen({ onRetry }: { readonly onRetry: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-brand text-2xl font-bold text-ink outline-none sm:text-3xl"
      >
        Não foi possível carregar esta página
      </h1>
      <p className="text-lg text-ink-secondary">
        Algo falhou do nosso lado ou a conexão caiu. Tente novamente em instantes.
      </p>
      <div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
