import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { IDEMPOTENCY_KEY_HEADER, idempotencyKeySchema } from '@bora-marca/contracts';
import type { Request } from 'express';

import { fieldInvalid } from './errors.js';

/** Lê e valida o header; ausente ou inválido vira `422` com erro global. */
export function parseIdempotencyKey(raw: string | undefined): string {
  const key = idempotencyKeySchema.safeParse(raw);
  if (!key.success) {
    throw fieldInvalid('', 'idempotency_key', 'Header Idempotency-Key ausente ou inválido.');
  }
  return key.data;
}

/**
 * Header `Idempotency-Key` obrigatório e validado (ARCHITECTURE §11.3). Use em toda mutação repetível;
 * documente com `@ApiIdempotencyKey()`.
 */
export const IdempotencyKey = createParamDecorator((_data: unknown, ctx: ExecutionContext) =>
  parseIdempotencyKey(ctx.switchToHttp().getRequest<Request>().header(IDEMPOTENCY_KEY_HEADER)),
);
