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
import { AppHttpError } from './http-errors.js';

const CODE_BY_STATUS: Partial<Record<number, ApiErrorCode>> = {
  400: 'bad_request',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'validation_failed',
  429: 'rate_limited',
};

const MESSAGE_BY_CODE: Record<ApiErrorCode, string> = {
  bad_request: 'Requisição inválida.',
  unauthenticated: 'Sessão ausente ou expirada.',
  forbidden: 'Acesso negado.',
  origin_not_allowed: 'Origem não permitida.',
  not_found: 'Recurso não encontrado.',
  conflict: 'Conflito com o estado atual do recurso.',
  idempotency_key_reused: 'Idempotency-Key já usada com outro conteúdo.',
  validation_failed: 'Dados inválidos.',
  rate_limited: 'Muitas tentativas. Tente novamente em instantes.',
  internal_error: 'Erro interno. Tente novamente.',
};

/**
 * Envelope único de erro em /api/v1. Nunca devolve stack trace, mensagem de driver/SQL ou detalhe interno;
 * erros inesperados são registrados só com nome, mensagem e requestId.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpError');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = req.requestId;

    if (exception instanceof AppHttpError) {
      sendError(res, exception.getStatus(), {
        code: exception.code,
        message: exception.message,
        requestId,
        fieldErrors: exception.fieldErrors,
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code = CODE_BY_STATUS[status] ?? (status >= 500 ? 'internal_error' : 'bad_request');
      sendError(res, status, { code, message: MESSAGE_BY_CODE[code], requestId });
      return;
    }

    const name = exception instanceof Error ? exception.name : 'UnknownError';
    this.logger.error(`unhandled ${name} requestId=${requestId}`);
    sendError(res, HttpStatus.INTERNAL_SERVER_ERROR, {
      code: 'internal_error',
      message: MESSAGE_BY_CODE.internal_error,
      requestId,
    });
  }
}
