'use client';

import { useRef, useState, type ButtonHTMLAttributes } from 'react';

/** Botão de ação: enquanto a promessa de `onClick` roda, novos cliques são ignorados. */
export function ActionButton({
  onClick,
  disabled,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> & {
  readonly onClick: () => unknown;
}) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  async function handle() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await onClick();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <button
      {...props}
      type="button"
      disabled={disabled || busy}
      aria-busy={busy}
      onClick={() => void handle()}
    />
  );
}
