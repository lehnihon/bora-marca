import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';

import { sendError } from './error-envelope.js';

/** JSON com limite pequeno; erro de parse/tamanho responde no envelope padrão em vez da página do Express. */
export function jsonBodyParser(limit = '64kb'): RequestHandler {
  const parse = express.json({ limit, strict: true });
  return (req: Request, res: Response, next: NextFunction) => {
    parse(req, res, (error?: unknown) => {
      if (!error) {
        next();
        return;
      }
      const tooLarge = (error as { type?: string }).type === 'entity.too.large';
      sendError(res, tooLarge ? 413 : 400, {
        code: 'bad_request',
        message: tooLarge ? 'Corpo da requisição muito grande.' : 'JSON inválido.',
        requestId: req.requestId,
      });
    });
  };
}
