'use client';

import { useRouter } from 'next/navigation';

import { cn } from '../lib/cn';
import { stepBackClass } from './step-back-class';

/**
 * Volta para a tela anterior; quem abriu o link direto vai para `fallback`. Quem acabou de enviar um
 * formulário (`?created=1`) também vai para `fallback`, que é a lista, e não ao passo anterior.
 */
export function BackButton({
  fallback = '/',
  className,
}: {
  readonly fallback?: string;
  readonly className?: string;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Voltar"
      onClick={() => {
        if (new URLSearchParams(window.location.search).has('created')) router.replace(fallback);
        else if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className={cn(stepBackClass, className)}
    >
      <span aria-hidden="true">‹</span>
    </button>
  );
}
