import { randomUUID } from 'node:crypto';

import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'x-request-id';
/** Header interno com o IP do cliente, definido só pelo servidor (sobrescreve qualquer valor recebido). */
export const CLIENT_IP_HEADER = 'x-bora-client-ip';

const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Definido por `requestIdMiddleware` antes de qualquer rota. */
      requestId: string;
    }
  }
}

/** Aceita o `x-request-id` do proxy quando seguro; senão gera um UUID. Devolve o id na resposta. */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(REQUEST_ID_HEADER);
  req.requestId = incoming && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, req.requestId);
  next();
}

/**
 * O Better Auth lê o IP para rate limit de um header. Para que um cliente não escolha o próprio IP, o valor
 * vem de `req.ip`, que respeita `trust proxy` (TRUST_PROXY_HOPS), e qualquer valor recebido é descartado.
 */
export function clientIpMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const ip = req.ip ?? req.socket.remoteAddress ?? '';
  req.headers[CLIENT_IP_HEADER] = ip;
  next();
}

/** `requestId` da requisição corrente, para auditoria e correlação, sem injetar `@Req()` no controller. */
export const RequestId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string =>
    ctx.switchToHttp().getRequest<Request>().requestId,
);
