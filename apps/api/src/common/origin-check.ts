import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { sendError } from './error-envelope.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function requestOrigin(req: Request): string | null {
  const origin = req.header('origin');
  if (origin && origin !== 'null') return origin;
  const referer = req.header('referer');
  if (!referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/**
 * Complemento à checagem do Better Auth em /api/auth/*, que só confere a origem quando há cookie: uma mutação
 * com `Origin` fora da allowlist é recusada mesmo sem cookie (evita login CSRF a partir de outro site).
 * Clientes nativos não enviam `Origin` e seguem para o Better Auth, que aplica as próprias regras.
 */
export function authOriginCheck(trustedOrigins: readonly string[]): RequestHandler {
  const allowed = new Set(trustedOrigins);
  return (req: Request, res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    const origin = requestOrigin(req);
    const hasCookie = Boolean(req.headers.cookie);
    if ((origin === null && !hasCookie) || (origin !== null && allowed.has(origin))) {
      next();
      return;
    }
    sendError(res, 403, {
      code: 'origin_not_allowed',
      message: 'Origem não permitida.',
      requestId: req.requestId,
    });
  };
}

/**
 * CSRF para /api/v1 (ARCHITECTURE §8.2): mutação autenticada por cookie só é aceita com Origin (ou Referer)
 * presente na allowlist. Requisições sem cookie não carregam sessão e seguem para o guard (401).
 * O Better Auth aplica a própria checagem em /api/auth/*.
 */
export function originCheck(trustedOrigins: readonly string[]): RequestHandler {
  const allowed = new Set(trustedOrigins);
  return (req: Request, res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method) || !req.headers.cookie) {
      next();
      return;
    }
    const origin = requestOrigin(req);
    if (origin && allowed.has(origin)) {
      next();
      return;
    }
    sendError(res, 403, {
      code: 'origin_not_allowed',
      message: 'Origem não permitida.',
      requestId: req.requestId,
    });
  };
}
