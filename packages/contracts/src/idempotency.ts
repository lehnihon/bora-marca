import { z } from 'zod';

/** Header das mutações repetíveis (ARCHITECTURE §11.3). */
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';

/** Gerado pelo cliente por intenção de operação (ex.: UUID); reutilizar com outro payload é `409`. */
export const idempotencyKeySchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, 'Idempotency-Key deve usar somente letras, números, "_" e "-"');
