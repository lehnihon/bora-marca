'use client';

import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { describeApiError } from '../../lib/api/errors';

const buttonClass =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Remoção em dois passos. */
export function RemoveItem({
  name,
  label,
  question,
  onRemove,
}: {
  readonly name: string;
  readonly label: string;
  readonly question?: string;
  readonly onRemove: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setError(null);
    try {
      await onRemove();
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border-subtle pt-6">
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      {confirming ? (
        <>
          <p className="text-ink">{question ?? `Remover “${name}” do seu catálogo?`}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={buttonClass} onClick={() => void confirm()}>
              Confirmar remoção
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={() => {
                setConfirming(false);
              }}
            >
              Cancelar
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setConfirming(true);
          }}
        >
          {label}
        </button>
      )}
    </div>
  );
}
