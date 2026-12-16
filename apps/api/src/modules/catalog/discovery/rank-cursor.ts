/** Cursor opaco da busca: a última posição `(score, id)` devolvida. */
import type { Ranked } from './ranking.js';

const UUID = /^[0-9a-f-]{36}$/;

export function encodeRankCursor({ score, id }: Ranked): string {
  return Buffer.from(JSON.stringify([score, id])).toString('base64url');
}

/** `null` para cursor adulterado ou malformado. */
export function decodeRankCursor(cursor: string): Ranked | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [score, id] = parsed as [unknown, unknown];
    if (typeof score !== 'number' || !Number.isFinite(score)) return null;
    if (typeof id !== 'string' || !UUID.test(id)) return null;
    return { score, id };
  } catch {
    return null;
  }
}
