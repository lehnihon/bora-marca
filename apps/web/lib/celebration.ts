/** Comemoração de horário marcado ou pedido feito: aparece uma vez, por cima da tela de detalhes. */
export interface Celebration {
  readonly id: number;
  readonly kind: 'appointment' | 'order';
}

let current: Celebration | null = null;
let nextId = 0;
const listeners = new Set<() => void>();

function publish(next: Celebration | null) {
  current = next;
  for (const listener of listeners) listener();
}

export function celebrate(kind: Celebration['kind']) {
  publish({ id: (nextId += 1), kind });
}

export const celebration = {
  dismiss: () => {
    publish(null);
  },
  snapshot: () => current,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
