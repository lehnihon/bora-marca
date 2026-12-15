/**
 * Remove chaves `undefined` de um patch parcial (PATCH): só o que o cliente enviou entra no `SET`.
 * `null` é preservado, pois significa "limpar o valor".
 */
export function definedFields<T extends object>(
  patch: T,
): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}
