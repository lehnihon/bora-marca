import type { Request, RequestHandler, Response } from 'express';

import { sendError } from '../../../common/error-envelope.js';
import type { LocalObjectStorage } from './local-object-storage.js';

function deny(req: Request, res: Response): void {
  sendError(res, 403, {
    code: 'forbidden',
    message: 'URL de armazenamento inválida ou expirada.',
    requestId: req.requestId,
  });
}

/** Lê o corpo cru até `maxBytes`; `null` se passar do limite (a conexão é encerrada pelo chamador). */
async function readLimited(req: Request, maxBytes: number): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    total += chunk.length;
    if (total > maxBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Executa as URLs assinadas do driver local (`PUT`/`GET /local-storage/:token`), como faria o Spaces: o token é a
 * única autorização, o `content-type` do upload precisa ser o assinado e o corpo não passa de `maxBytes`.
 * Montado só quando o driver é `local`; atrás de proxy, `/local-storage/*` precisa chegar à API.
 */
export function localStorageHandler(storage: LocalObjectStorage): RequestHandler {
  return (req, res, next) => {
    const token = req.path.replace(/^\//, '');
    const grant = storage.verify(token);
    if (!grant) {
      deny(req, res);
      return;
    }

    if (req.method === 'PUT' && grant.op === 'put') {
      const contentType = (req.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase();
      if (!contentType || contentType !== grant.contentType) {
        deny(req, res);
        return;
      }
      const declared = Number(req.headers['content-length'] ?? 'NaN');
      const maxBytes = grant.maxBytes ?? 0;
      if (Number.isFinite(declared) && declared > maxBytes) {
        sendError(res, 413, {
          code: 'bad_request',
          message: 'Arquivo maior que o permitido.',
          requestId: req.requestId,
        });
        return;
      }
      readLimited(req, maxBytes)
        .then(async (body) => {
          if (body === null) {
            res.setHeader('connection', 'close');
            sendError(res, 413, {
              code: 'bad_request',
              message: 'Arquivo maior que o permitido.',
              requestId: req.requestId,
            });
            return;
          }
          await storage.write(grant.key, body, contentType);
          res.status(200).end();
        })
        .catch(next);
      return;
    }

    if (req.method === 'GET' && grant.op === 'get') {
      storage
        .head(grant.key)
        .then(async (object) => {
          if (!object) {
            sendError(res, 404, {
              code: 'not_found',
              message: 'Objeto não encontrado.',
              requestId: req.requestId,
            });
            return;
          }
          const body = await storage.read(grant.key, object.byteSize);
          res
            .status(200)
            .set({
              'content-type': object.contentType ?? 'application/octet-stream',
              'cache-control': 'private, no-store',
              'x-content-type-options': 'nosniff',
            })
            .send(body);
        })
        .catch(next);
      return;
    }

    deny(req, res);
  };
}
