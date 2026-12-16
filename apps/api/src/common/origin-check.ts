import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { sendError } from './error-envelope.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Header que o `@better-auth/expo` envia com o scheme do app (`boramarca://`), já que o fetch nativo
 * não manda `Origin`. Só vale na ausência de `Origin`: um site não consegue enviá-lo cross-origin sem
 * preflight, e o CORS só libera a allowlist web.
 */
export const NATIVE_ORIGIN_HEADER = 'expo-origin';

const CUSTOM_SCHEME = /^([a-z][a-z0-9+.-]*):\/\//;

interface RequestOrigin {
  readonly value: string;
  /** Veio de `expo-origin` (app nativo), não de `Origin`/`Referer` de navegador. */
  readonly native: boolean;
}

function requestOrigin(req: Request): RequestOrigin | null {
  const origin = req.header('origin');
  if (origin && origin !== 'null') return { value: origin, native: false };
  const nativeOrigin = req.header(NATIVE_ORIGIN_HEADER);
  if (nativeOrigin) return { value: nativeOrigin, native: true };
  const referer = req.header('referer');
  if (!referer) return null;
  try {
    return { value: new URL(referer).origin, native: false };
  } catch {
    return null;
  }
}

/**
 * Origem web: igualdade exata com a allowlist. Origem nativa: o scheme do app (`boramarca://`) na
 * allowlist cobre o app inteiro, como no Better Auth; em desenvolvimento o Expo inclui o host do
 * Metro (`boramarca://192.168.0.10:8081`). Esquemas http(s) nunca entram por esse caminho.
 */
function isAllowed(origin: RequestOrigin, allowed: ReadonlySet<string>): boolean {
  if (allowed.has(origin.value)) return true;
  if (!origin.native) return false;
  const scheme = CUSTOM_SCHEME.exec(origin.value)?.[1];
  return (
    scheme !== undefined && scheme !== 'http' && scheme !== 'https' && allowed.has(`${scheme}://`)
  );
}

/**
 * Complemento à checagem do Better Auth em /api/auth/*, que só confere a origem quando há cookie: uma mutação
 * com `Origin` fora da allowlist é recusada mesmo sem cookie (evita login CSRF a partir de outro site).
 * Clientes nativos não enviam `Origin` e seguem para o Better Auth, que aplica as próprias regras; o app
 * Expo com sessão se identifica por `expo-origin`, que, se confiável, é repassado como `Origin` para a
 * checagem do próprio Better Auth (papel do plugin `expo()` do servidor, sem depender dele).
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
    if ((origin === null && !hasCookie) || (origin !== null && isAllowed(origin, allowed))) {
      // O Better Auth só lê `Origin`/`Referer`: a origem nativa já validada segue como `Origin`.
      if (origin?.native) req.headers.origin = origin.value;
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
 * CSRF para /api/v1 (ARCHITECTURE §8.2): mutação autenticada por cookie só é aceita com Origin (ou Referer;
 * no app nativo, `expo-origin`) presente na allowlist. Requisições sem cookie não carregam sessão e seguem para o guard (401).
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
    if (origin && isAllowed(origin, allowed)) {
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
