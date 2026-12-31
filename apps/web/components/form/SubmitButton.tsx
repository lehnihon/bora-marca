'use client';

import { cn } from '../../lib/cn';
import { dangerButton } from '../danger-class';

const plain =
  'inline-flex min-h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-progress disabled:opacity-80 sm:w-auto';

/** Botão de envio: desabilitado só durante o envio, com rótulo de progresso anunciado. */
export function SubmitButton({
  pending,
  label,
  pendingLabel,
  danger = false,
}: {
  readonly pending: boolean;
  readonly label: string;
  readonly pendingLabel: string;
  readonly danger?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={danger ? cn(dangerButton, 'min-h-12 w-full px-5 sm:w-auto') : plain}
    >
      <span aria-live="polite">{pending ? pendingLabel : label}</span>
    </button>
  );
}
