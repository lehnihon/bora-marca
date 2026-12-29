'use client';

import { CART_MAX_QUANTITY } from '@bora-marca/contracts';

const button =
  'flex size-11 items-center justify-center rounded-full border-2 text-xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Contador de unidades; o nome do item vai nos rótulos para o leitor de tela. */
export function QuantityStepper({
  name,
  value,
  onChange,
}: {
  readonly name: string;
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      {value > 0 ? (
        <>
          <button
            type="button"
            aria-label={`Tirar uma unidade de ${name}`}
            className={`${button} border-border-strong text-ink`}
            onClick={() => {
              onChange(value - 1);
            }}
          >
            −
          </button>
          <span className="min-w-6 text-center font-semibold tabular-nums" aria-live="polite">
            <span className="sr-only">{name}: </span>
            {value}
          </span>
        </>
      ) : null}
      <button
        type="button"
        aria-label={`Adicionar ${name}`}
        disabled={value >= CART_MAX_QUANTITY}
        className={`${button} border-brand-primary text-brand-primary disabled:opacity-50`}
        onClick={() => {
          onChange(value + 1);
        }}
      >
        +
      </button>
    </span>
  );
}
