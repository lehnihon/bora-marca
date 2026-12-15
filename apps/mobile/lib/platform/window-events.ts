/**
 * O efeito de persistência do Bit Form 2.2.35 registra `beforeunload` sempre que `window` existe.
 * No React Native `window` é o objeto global, sem `addEventListener`, e o store loga erro ao iniciar.
 * Não há `beforeunload` no app, então ouvintes de janela são no-op. Remover quando o Bit Form
 * checar `typeof window.addEventListener === 'function'`.
 */
const target = globalThis as typeof globalThis & {
  addEventListener?: unknown;
  removeEventListener?: unknown;
};

if (typeof target.addEventListener !== 'function') {
  target.addEventListener = () => undefined;
}
if (typeof target.removeEventListener !== 'function') {
  target.removeEventListener = () => undefined;
}

export {};
