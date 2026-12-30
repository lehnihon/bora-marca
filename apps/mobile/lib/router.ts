import { useRouter as useExpoRouter } from 'expo-router';
import { useMemo } from 'react';

import { firstNavigation } from './navigation-lock';

type Router = ReturnType<typeof useExpoRouter>;

/**
 * O `useRouter` do app: `push` empilha uma tela a cada chamada, então o toque duplo abria a mesma
 * tela duas vezes (e o "Voltar" mostrava a cópia). Aqui o segundo toque é ignorado.
 */
export function useRouter(): Router & {
  /**
   * Depois de um envio: tira o formulário (e o que levou a ele) da pilha, volta à lista e abre o
   * que foi criado. O "Voltar" dali cai na lista, nunca no formulário.
   */
  readonly finishTo: (
    list: Parameters<Router['dismissTo']>[0],
    detail: Parameters<Router['push']>[0],
  ) => void;
} {
  const router = useExpoRouter();
  return useMemo(
    () => ({
      ...router,
      push: (...args: Parameters<Router['push']>) => {
        if (firstNavigation(`push ${JSON.stringify(args[0])}`)) router.push(...args);
      },
      finishTo: (
        list: Parameters<Router['dismissTo']>[0],
        detail: Parameters<Router['push']>[0],
      ) => {
        if (!firstNavigation(`finish ${JSON.stringify(detail)}`)) return;
        router.dismissTo(list);
        router.push(detail);
      },
      back: () => {
        if (firstNavigation('back')) router.back();
      },
    }),
    [router],
  );
}
