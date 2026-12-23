import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorCode } from '@bora-marca/contracts';
import type { Request, Response } from 'express';

import { sendError } from './error-envelope.js';
import { DEFAULT_MESSAGE_BY_CODE, DomainError } from './errors.js';

/** Único lugar que conhece status HTTP de erros de domínio. Exaustivo: código novo no contrato exige status aqui. */
export const STATUS_BY_CODE: Readonly<Record<ApiErrorCode, HttpStatus>> = {
  bad_request: HttpStatus.BAD_REQUEST,
  unauthenticated: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  origin_not_allowed: HttpStatus.FORBIDDEN,
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  idempotency_key_reused: HttpStatus.CONFLICT,
  insufficient_credits: HttpStatus.CONFLICT,
  account_type_not_allowed: HttpStatus.FORBIDDEN,
  booking_limit_reached: HttpStatus.CONFLICT,
  booking_restricted: HttpStatus.CONFLICT,
  validation_failed: HttpStatus.UNPROCESSABLE_ENTITY,
  rate_limited: HttpStatus.TOO_MANY_REQUESTS,
  internal_error: HttpStatus.INTERNAL_SERVER_ERROR,
  service_unavailable: HttpStatus.SERVICE_UNAVAILABLE,
};

/** Exceções do próprio Nest (rota inexistente, corpo malformado) são traduzidas pelo status. */
const CODE_BY_NEST_STATUS: Partial<Record<number, ApiErrorCode>> = {
  400: 'bad_request',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'validation_failed',
  429: 'rate_limited',
  503: 'service_unavailable',
};

/**
 * Envelope único de erro em /api/v1. Nunca devolve stack trace, mensagem de driver/SQL ou detalhe interno;
 * erros inesperados são registrados só com nome e requestId.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpError');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = req.requestId;

    if (exception instanceof DomainError) {
      sendError(res, STATUS_BY_CODE[exception.code], {
        code: exception.code,
        message: exception.message,
        requestId,
        fieldErrors: exception.fieldErrors ? [...exception.fieldErrors] : undefined,
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code =
        CODE_BY_NEST_STATUS[status] ?? (status >= 500 ? 'internal_error' : 'bad_request');
      sendError(res, status, { code, message: DEFAULT_MESSAGE_BY_CODE[code], requestId });
      return;
    }

    const name = exception instanceof Error ? exception.name : 'UnknownError';
    this.logger.error(`unhandled ${name} requestId=${requestId}`);
    sendError(res, HttpStatus.INTERNAL_SERVER_ERROR, {
      code: 'internal_error',
      message: DEFAULT_MESSAGE_BY_CODE.internal_error,
      requestId,
    });
  }
}
