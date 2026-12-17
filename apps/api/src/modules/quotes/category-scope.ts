/** A categoria pedida vale para quem atende abaixo dela; o opt-out vale de cima para baixo. */
export function categoryScope(
  all: readonly { id: string; parentId: string | null }[],
  categoryId: string,
): { below: string[]; above: string[] } {
  const below = new Set([categoryId]);
  for (let size = 0; size !== below.size;) {
    size = below.size;
    for (const item of all) if (item.parentId && below.has(item.parentId)) below.add(item.id);
  }
  const above = new Set([categoryId]);
  for (let size = 0; size !== above.size;) {
    size = above.size;
    for (const item of all) if (above.has(item.id) && item.parentId) above.add(item.parentId);
  }
  return { below: [...below], above: [...above] };
}
