import { useRouter as useExpoRouter } from 'expo-router';
import { useMemo } from 'react';

import { firstNavigation } from './navigation-lock';

type Router = ReturnType<typeof useExpoRouter>;

/**
 * O `useRouter` do app: `push` empilha uma tela a cada chamada, então o toque duplo abria a mesma
 * tela duas vezes (e o "Voltar" mostrava a cópia). Aqui o segundo toque é ignorado.
 */
export function useRouter(): Router {
  const router = useExpoRouter();
  return useMemo(
    () => ({
      ...router,
      push: (...args: Parameters<Router['push']>) => {
        if (firstNavigation(`push ${JSON.stringify(args[0])}`)) router.push(...args);
      },
      back: () => {
        if (firstNavigation('back')) router.back();
      },
    }),
    [router],
  );
}
