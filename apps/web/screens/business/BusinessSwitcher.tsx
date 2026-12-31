'use client';

import { Dialog } from '@base-ui/react/dialog';
import type { ManagedBusinessSummary } from '@bora-marca/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { cn } from '../../lib/cn';
import { saveDefaultBusiness } from '../../lib/default-business-action';
import { routes } from '../../lib/navigation';

const row =
  'flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left font-semibold text-ink hover:bg-subtle hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Nome do negócio aberto; tocar nele troca de negócio. */
export function BusinessSwitcher({
  businesses,
  businessId,
  name,
  area = 'today',
  inverse = false,
}: {
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly businessId: string;
  readonly name: string;
  /** Parte do negócio que abre depois da troca; vazio é a tela "Negócio". */
  readonly area?: 'today' | '';
  /** Sobre o bloco azul. */
  readonly inverse?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function choose(id: string) {
    await saveDefaultBusiness(id);
    setOpen(false);
    if (id === businessId) return;
    router.push(`${routes.business}/${id}${area ? `/${area}` : ''}`);
    // O menu das outras páginas é montado no servidor, a partir do negócio escolhido.
    router.refresh();
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label={`Trocar de negócio. Atual: ${name}`}
        className={cn(
          'flex min-h-11 min-w-0 items-center gap-2 rounded-md text-left font-semibold break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
          inverse ? 'text-inverse' : 'text-ink',
        )}
      >
        <span className="min-w-0 break-words">{name}</span>
        <span aria-hidden="true">▾</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-ink/50" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg bg-canvas p-5 text-ink shadow-lg">
          <Dialog.Title className="font-brand text-lg font-semibold">Seus negócios</Dialog.Title>
          <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-raised">
            {businesses.map((business) => (
              <li key={business.id}>
                <button
                  type="button"
                  className={row}
                  aria-current={business.id === businessId ? 'true' : undefined}
                  onClick={() => {
                    void choose(business.id);
                  }}
                >
                  <span className="min-w-0 break-words">{business.name}</span>
                  {business.id === businessId ? (
                    <span className="text-sm text-ink-secondary">Aberto agora</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-raised">
            <li>
              <Link href={`${routes.business}/new`} className={row}>
                Criar outro perfil
              </Link>
            </li>
            <li>
              <Link href={`${routes.business}/find`} className={row}>
                Já estou na lista
              </Link>
            </li>
          </ul>
          <Dialog.Close className="min-h-11 rounded-md font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Fechar
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
