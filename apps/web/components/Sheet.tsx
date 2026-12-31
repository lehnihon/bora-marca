'use client';

import { Dialog } from '@base-ui/react/dialog';
import type { ReactNode } from 'react';

/** Painel que sobe de baixo no celular e fica centrado em telas largas, com foco preso e Esc. */
export function Sheet({
  title,
  open,
  onOpenChange,
  children,
}: {
  readonly title: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-ink/50" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-lg bg-raised p-5 text-ink shadow-lg sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-lg">
          <Dialog.Title className="font-brand text-lg font-semibold">{title}</Dialog.Title>
          {children}
          <Dialog.Close className="min-h-11 font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Fechar
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
