import { randomUUID } from 'node:crypto';

import type { Request, Response } from 'express';

const NAME = 'bm_device';
const PATTERN = new RegExp(`(?:^|;\\s*)${NAME}=([0-9a-f-]{36})(?:;|$)`);

/**
 * Identificador aleatório do aparelho, só para limitar pedidos de código (FR-CLAIM-006). Apagar o cookie zera
 * essa camada; destino, conta e rede continuam valendo.
 */
export function deviceId(req: Request, res: Response, secure: boolean): string {
  const found = PATTERN.exec(req.headers.cookie ?? '')?.[1];
  if (found) return found;
  const id = randomUUID();
  res.append(
    'Set-Cookie',
    `${NAME}=${id}; Path=/api/v1/claims; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`,
  );
  return id;
}
