/**
 * Cursor opaco de paginação por chave composta `(instante, uuid)` com ordenação estável (ARCHITECTURE §11.3).
 * Formato: base64url(JSON [ISO-8601, uuid]). Qualquer coleção ordenada por timestamp + id reutiliza este par.
 */
export interface CursorKey {
  readonly at: Date;
  readonly id: string;
}

const UUID = /^[0-9a-f-]{36}$/;

export function encodeCursor({ at, id }: CursorKey): string {
  return Buffer.from(JSON.stringify([at.toISOString(), id])).toString('base64url');
}

/** Devolve `null` para cursor adulterado ou malformado; o service decide o erro. */
export function decodeCursor(cursor: string): CursorKey | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [rawAt, id] = parsed as [unknown, unknown];
    if (typeof rawAt !== 'string' || typeof id !== 'string') return null;
    const at = new Date(rawAt);
    if (Number.isNaN(at.getTime()) || !UUID.test(id)) return null;
    return { at, id };
  } catch {
    return null;
  }
}
