'use client';

import { useState } from 'react';

import { describeApiError } from '../../lib/api/errors';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';
import { dangerButton } from '../../components/danger-class';
import { cn } from '../../lib/cn';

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

  async function confirm() {
    try {
      await onRemove();
      toast.success(`“${name}” removido`);
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border-subtle pt-6">
      {confirming ? (
        <>
          <p className="text-ink">{question ?? `Remover “${name}” do seu catálogo?`}</p>
          <div className="flex flex-wrap gap-3">
            <ActionButton className={dangerButton} onClick={() => confirm()}>
              Confirmar remoção
            </ActionButton>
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
          className={cn(dangerButton, 'w-fit')}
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
