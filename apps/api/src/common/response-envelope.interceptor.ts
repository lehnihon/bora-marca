import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { DataEnvelope, PageEnvelope } from '@bora-marca/contracts';
import type { Request } from 'express';
import { map, type Observable } from 'rxjs';

import { PageResult } from './page.js';

/** Envelopa a resposta de sucesso; `PageResult` vira lista com `meta.page` (ADR 0015). */
export function toEnvelope(
  value: unknown,
  requestId: string,
): DataEnvelope<unknown> | PageEnvelope<unknown> {
  if (value instanceof PageResult) {
    return { data: [...(value.items as unknown[])], meta: { requestId, page: value.page } };
  }
  return { data: value ?? null, meta: { requestId } };
}

/**
 * Toda resposta de sucesso de /api/v1 sai como `{ data, meta }`. Controllers devolvem só o DTO ou `PageResult`;
 * erros seguem pelo `AllExceptionsFilter` como `{ error }`. `/api/auth/*` não passa pelo Nest e não é afetado.
 */
@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { requestId } = context.switchToHttp().getRequest<Request>();
    return next.handle().pipe(map((value: unknown) => toEnvelope(value, requestId)));
  }
}
