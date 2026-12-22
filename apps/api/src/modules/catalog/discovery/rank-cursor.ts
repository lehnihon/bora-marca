/** Cursor opaco da busca: a última posição devolvida, com todas as chaves de ordenação. */
import type { Ranked } from './ranking.js';

const UUID = /^[0-9a-f-]{36}$/;

export function encodeRankCursor(rank: Ranked): string {
  const { score, featured, proximity, reviewCount, updatedAt, id } = rank;
  const values = [score, Number(featured), proximity, reviewCount, updatedAt, id];
  return Buffer.from(JSON.stringify(values)).toString('base64url');
}

/** `null` para cursor adulterado ou malformado. */
export function decodeRankCursor(cursor: string): Ranked | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!Array.isArray(parsed) || parsed.length !== 6) return null;
    const values = parsed.slice(0, 5);
    const id: unknown = parsed[5];
    if (!values.every((value) => typeof value === 'number' && Number.isFinite(value))) return null;
    if (typeof id !== 'string' || !UUID.test(id)) return null;
    const [score, featured, proximity, reviewCount, updatedAt] = values as number[] as [
      number,
      number,
      number,
      number,
      number,
    ];
    return { id, score, featured: featured === 1, proximity, reviewCount, updatedAt };
  } catch {
    return null;
  }
}
