/** Fila de avisos rápidos da superfície: sucesso some sozinho; erro fica até ser fechado. */
export interface Toast {
  readonly id: number;
  readonly tone: 'success' | 'error';
  readonly message: string;
}

const SUCCESS_MS = 4000;
const MAX = 3;

let items: readonly Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

function publish(next: readonly Toast[]) {
  items = next;
  for (const listener of listeners) listener();
}

function dismiss(id: number) {
  publish(items.filter((item) => item.id !== id));
}

function show(tone: Toast['tone'], message: string) {
  const id = (nextId += 1);
  // A mesma mensagem não empilha.
  publish([...items.filter((item) => item.message !== message), { id, tone, message }].slice(-MAX));
  if (tone === 'success') setTimeout(dismiss, SUCCESS_MS, id);
}

export const toast = {
  success: (message: string) => {
    show('success', message);
  },
  error: (message: string) => {
    show('error', message);
  },
  dismiss,
  clear: () => {
    publish([]);
  },
  snapshot: () => items,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
