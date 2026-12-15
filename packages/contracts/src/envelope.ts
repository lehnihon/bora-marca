import { z } from 'zod';

/**
 * Envelope de sucesso de /api/v1 (ADR 0015). Recurso único: `{ data, meta }`; lista paginada: `{ data: [], meta }`
 * com `meta.page`. Erros usam `{ error }` (`apiErrorSchema`); os dois formatos nunca coexistem no mesmo corpo.
 * Não há `message` de sucesso: texto de interface é responsabilidade do cliente.
 */
export const responseMetaSchema = z.object({
  /** Igual ao header `x-request-id`; use em suporte e correlação de logs. */
  requestId: z.string().min(1),
});

/** Paginação por cursor opaco com ordenação estável; sem `total` (ARCHITECTURE §11.3). */
export const pageMetaSchema = z.object({
  limit: z.number().int().min(1),
  /** `null` quando não há próxima página. */
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
});

export function dataEnvelopeSchema<T extends z.ZodType>(data: T) {
  return z.object({ data, meta: responseMetaSchema });
}

export function pageEnvelopeSchema<T extends z.ZodType>(item: T) {
  return z.object({
    data: z.array(item),
    meta: responseMetaSchema.extend({ page: pageMetaSchema }),
  });
}

export type ResponseMeta = z.infer<typeof responseMetaSchema>;
export type PageMeta = z.infer<typeof pageMetaSchema>;

export interface DataEnvelope<T> {
  data: T;
  meta: ResponseMeta;
}

export interface PageEnvelope<T> {
  data: T[];
  meta: ResponseMeta & { page: PageMeta };
}
