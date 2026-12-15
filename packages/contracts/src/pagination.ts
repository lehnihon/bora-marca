import { z } from 'zod';

export const PAGE_LIMIT_DEFAULT = 20;
export const PAGE_LIMIT_MAX = 100;

/** Query de paginação por cursor opaco, com ordenação estável definida pelo servidor. */
export const cursorPageQuerySchema = z.object({
  cursor: z
    .string()
    .min(1)
    .max(512)
    .regex(/^[A-Za-z0-9_-]+$/, 'Cursor inválido')
    .optional(),
  limit: z.coerce.number().int().min(1).max(PAGE_LIMIT_MAX).default(PAGE_LIMIT_DEFAULT),
});

export type CursorPageQuery = z.infer<typeof cursorPageQuerySchema>;
