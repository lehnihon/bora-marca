import type { ReactNode } from 'react';

import { type CartLine, countLabel, totalLabel } from '../../lib/cart';

/** Resumo e próximo passo sempre à vista, acima das abas do celular. */
export function CartBar({
  lines,
  children,
}: {
  readonly lines: readonly CartLine[];
  readonly children: ReactNode;
}) {
  return (
    <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-raised p-3 md:bottom-4">
      <p role="status" className="text-ink">
        {lines.length === 0 ? (
          'Escolha pelo menos um item.'
        ) : (
          <>
            <span className="block text-sm text-ink-secondary">{countLabel(lines)}</span>
            <span className="block font-brand text-lg font-semibold">{totalLabel(lines)}</span>
          </>
        )}
      </p>
      {children}
    </div>
  );
}
