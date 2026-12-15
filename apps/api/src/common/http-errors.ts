import { HttpException, HttpStatus } from '@nestjs/common';
import type { ApiErrorCode, FieldError } from '@bora-marca/contracts';

/** Erro de aplicação com código estável do envelope (ARCHITECTURE §11.3). */
export class AppHttpError extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ApiErrorCode,
    message: string,
    readonly fieldErrors?: FieldError[],
  ) {
    super({ code, message }, status);
  }
}

export const unauthenticated = () =>
  new AppHttpError(HttpStatus.UNAUTHORIZED, 'unauthenticated', 'Sessão ausente ou expirada.');
export const forbidden = (message = 'Acesso negado.') =>
  new AppHttpError(HttpStatus.FORBIDDEN, 'forbidden', message);
/** Usado também para recursos alheios quando a política não deve revelar existência. */
export const notFound = (message = 'Recurso não encontrado.') =>
  new AppHttpError(HttpStatus.NOT_FOUND, 'not_found', message);
export const conflict = (message: string) =>
  new AppHttpError(HttpStatus.CONFLICT, 'conflict', message);
export const validationFailed = (fieldErrors: FieldError[]) =>
  new AppHttpError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'validation_failed',
    'Dados inválidos.',
    fieldErrors,
  );
