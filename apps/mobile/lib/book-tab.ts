import { useSyncExternalStore } from 'react';

/** Marca, na rota de marcação, que ela começou na aba Marcar. */
export const FROM_BOOK_TAB = 'marcar';

let version = 0;
const listeners = new Set<() => void>();

/** Cancelar ou concluir a marcação zera as etapas guardadas na aba Marcar. */
export function resetBookTab() {
  version += 1;
  for (const listener of listeners) listener();
}

export function useBookTabVersion(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => version,
  );
}
