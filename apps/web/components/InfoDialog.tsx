'use client';

import { Dialog } from '@base-ui/react/dialog';

import { InfoIcon } from './icons';

/** Ícone "Sobre esta tela": a explicação abre num modal, com foco preso e Esc para fechar. */
export function InfoDialog({ title, info }: { readonly title: string; readonly info: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Sobre esta tela"
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <InfoIcon />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-ink/50" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[80dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg bg-raised p-5 text-ink shadow-lg">
          <Dialog.Title className="font-brand text-lg font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="text-md">{info}</Dialog.Description>
          <Dialog.Close className="min-h-12 rounded-md bg-action-primary px-5 font-semibold text-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Entendi
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
