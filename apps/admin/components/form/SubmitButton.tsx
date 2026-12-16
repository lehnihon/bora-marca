'use client';

/** Botão de envio: desabilitado só durante o envio, com rótulo de progresso anunciado. */
export function SubmitButton({
  pending,
  label,
  pendingLabel,
}: {
  readonly pending: boolean;
  readonly label: string;
  readonly pendingLabel: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-progress disabled:opacity-80 sm:w-auto"
    >
      <span aria-live="polite">{pending ? pendingLabel : label}</span>
    </button>
  );
}
