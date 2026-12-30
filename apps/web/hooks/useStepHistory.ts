'use client';

import { useCallback, useEffect, useRef } from 'react';

/** Quantas etapas desta tela estão empilhadas no histórico, a partir da entrada de chegada. */
function depth(): number {
  const state = window.history.state as { stepDepth?: unknown } | null;
  return typeof state?.stepDepth === 'number' ? state.stepDepth : 0;
}

function urlFor(step: string) {
  const url = new URL(window.location.href);
  url.searchParams.set('step', step);
  return url;
}

/**
 * Cada etapa vira uma entrada do histórico (`?step=`), para o voltar do navegador recuar uma etapa
 * em vez de sair da tela. O estado continua em memória; o endereço só diz qual etapa mostrar.
 */
export function useStepHistory(onStep: (requested: string | null) => void) {
  const latest = useRef(onStep);
  useEffect(() => {
    latest.current = onStep;
  });
  const unwinding = useRef<(() => void) | null>(null);

  useEffect(() => {
    const listener = () => {
      if (unwinding.current) {
        unwinding.current();
        unwinding.current = null;
        return;
      }
      latest.current(new URLSearchParams(window.location.search).get('step'));
    };
    window.addEventListener('popstate', listener);
    return () => {
      window.removeEventListener('popstate', listener);
    };
  }, []);

  const push = useCallback((step: string) => {
    window.history.pushState({ stepDepth: depth() + 1 }, '', urlFor(step));
  }, []);

  /** Volta pelo histórico quando há etapa empilhada; sem ela, troca a entrada atual. */
  const back = useCallback((step: string) => {
    if (depth() > 0) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, '', urlFor(step));
    latest.current(step);
  }, []);

  /** Volta à entrada de chegada antes de sair da tela, para o voltar não cair numa etapa vencida. */
  const unwind = useCallback(() => {
    const count = depth();
    if (count === 0) return Promise.resolve();
    return new Promise<void>((resolve) => {
      unwinding.current = resolve;
      window.history.go(-count);
    });
  }, []);

  return { push, back, unwind };
}
