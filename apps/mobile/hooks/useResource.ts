import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiRequestError, describeApiError } from '../lib/api/errors';

export type Resource<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly data: T }
  | { readonly status: 'error'; readonly message: string };

/**
 * Carrega pela API quando `key` muda e em `reload`. Só a resposta do pedido mais recente vale. Em `401` o cliente
 * HTTP já encerrou a sessão, então a tela não mostra erro.
 */
export function useResource<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ readonly key: string; readonly value: Resource<T> }>({
    key,
    value: { status: 'loading' },
  });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });

  useEffect(() => {
    let active = true;
    latest.current().then(
      (data) => {
        if (active) setState({ key, value: { status: 'ready', data } });
      },
      (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiRequestError && error.code === 'unauthenticated') return;
        setState({ key, value: { status: 'error', message: describeApiError(error) } });
      },
    );
    return () => {
      active = false;
    };
  }, [key, attempt]);

  const reload = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);
  // Resultado de outra chave não é exibido como se fosse o desta.
  const value: Resource<T> = state.key === key ? state.value : { status: 'loading' };
  return { resource: value, reload };
}
