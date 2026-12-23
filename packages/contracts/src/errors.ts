import { z } from 'zod';

/** Códigos estáveis do envelope de erro (ARCHITECTURE §11.3). Clientes decidem pelo código, nunca pela mensagem. */
export const apiErrorCodeSchema = z.enum([
  'bad_request',
  'unauthenticated',
  'forbidden',
  'account_type_not_allowed',
  'origin_not_allowed',
  'not_found',
  'conflict',
  'idempotency_key_reused',
  'insufficient_credits',
  'booking_limit_reached',
  'booking_restricted',
  'validation_failed',
  'rate_limited',
  'internal_error',
  'service_unavailable',
]);

/** Erro de campo endereçável pelo path do payload (`address.zip`, `items.0.quantity`). */
export const fieldErrorSchema = z.object({
  path: z.string(),
  code: z.string().min(1),
  message: z.string().min(1),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string().min(1),
    requestId: z.string().min(1),
    /** Presente somente em `422 validation_failed`. Path vazio (`""`) significa erro global. */
    fieldErrors: z.array(fieldErrorSchema).optional(),
  }),
});

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;
export type FieldError = z.infer<typeof fieldErrorSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;

/** Converte os issues do Zod em `fieldErrors`, juntando o path por ponto. */
export function toFieldErrors(issues: readonly z.core.$ZodIssue[]): FieldError[] {
  return issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    code: issue.code,
    message: issue.message,
  }));
}
