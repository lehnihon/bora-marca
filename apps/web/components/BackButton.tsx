'use client';

import { useRouter } from 'next/navigation';

import { cn } from '../lib/cn';

/** Volta para a tela anterior nas telas internas do celular, onde não há barra de topo. */
export function BackButton({ className }: { readonly className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        router.back();
      }}
      className={cn(
        '-mb-2 inline-flex min-h-11 w-fit cursor-pointer items-center font-semibold text-brand-primary md:hidden',
        className,
      )}
    >
      ‹ Voltar
    </button>
  );
}
