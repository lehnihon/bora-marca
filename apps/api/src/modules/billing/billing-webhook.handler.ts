import { Logger } from '@nestjs/common';
import express, { type RequestHandler } from 'express';

import { sendError } from '../../common/error-envelope.js';
import type { BillingService } from './billing.service.js';
import type { PaymentProviderPort } from './payment-provider.port.js';

const logger = new Logger('BillingWebhook');

/**
 * Webhook do provedor, fora de `/api/v1` (sem sessão, CSRF nem envelope): o segredo e a assinatura sobre o corpo cru
 * são a única autorização. Responde 200 também para evento ignorado ou repetido, para o provedor não reenviar.
 */
export function billingWebhookHandler(
  provider: PaymentProviderPort,
  billing: BillingService,
): RequestHandler[] {
  return [
    express.raw({ type: () => true, limit: '64kb' }),
    (req, res, next) => {
      const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const headers: Record<string, string | undefined> = {};
      for (const name of ['x-webhook-secret', 'x-webhook-signature']) {
        const value = req.headers[name];
        headers[name] = Array.isArray(value) ? value[0] : value;
      }
      const event = provider.verifyWebhook({ rawBody: body, headers });
      if (!event) {
        sendError(res, 401, {
          code: 'unauthenticated',
          message: 'Webhook não autorizado.',
          requestId: req.requestId,
        });
        return;
      }
      billing
        .apply(event)
        .then((outcome) => {
          logger.log(`evento ${event.kind}: ${outcome}`);
          res.status(200).json({ received: true });
        })
        .catch(next);
    },
  ];
}
