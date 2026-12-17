import 'reflect-metadata';

import { type LoggerService, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { toNodeHandler } from 'better-auth/node';

import { AppModule } from './app.module.js';
import { billingWebhookHandler } from './modules/billing/billing-webhook.handler.js';
import { BillingService } from './modules/billing/billing.service.js';
import {
  PAYMENT_PROVIDER,
  type PaymentProviderPort,
} from './modules/billing/payment-provider.port.js';
import { jsonBodyParser } from './common/body-parser.js';
import { authOriginCheck, originCheck } from './common/origin-check.js';
import {
  clientIpMiddleware,
  REQUEST_ID_HEADER,
  requestIdMiddleware,
} from './common/request-context.js';
import type { AppConfig } from './config/env.js';
import type { CoreOverrides } from './core.module.js';
import { AUTH, type Auth } from './modules/auth/auth.factory.js';
import {
  LOCAL_STORAGE_PATH,
  LocalObjectStorage,
} from './modules/media/storage/local-object-storage.js';
import { localStorageHandler } from './modules/media/storage/local-storage.handler.js';
import {
  OBJECT_STORAGE,
  type ObjectStoragePort,
} from './modules/media/storage/object-storage.port.js';

export interface HttpAppOptions extends CoreOverrides {
  readonly logger?: LoggerService | false;
}

/**
 * Monta a aplicação HTTP sem abrir porta (usada por `main.ts` e pelos testes). Ordem do Express:
 * request id → IP confiável → CORS → Better Auth em /api/auth/* (corpo cru) → JSON e CSRF em /api/v1 → Nest.
 */
export async function createHttpApp(
  config: AppConfig,
  options: HttpAppOptions = {},
): Promise<NestExpressApplication> {
  const { logger, ...overrides } = options;
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(config, overrides),
    {
      bodyParser: false,
      logger: logger ?? new Logger(),
      abortOnError: false,
    },
  );

  app.set('trust proxy', config.trustProxyHops);
  app.disable('x-powered-by');

  const http = app.getHttpAdapter().getInstance();
  http.use(requestIdMiddleware);
  http.use(clientIpMiddleware);

  const allowed = new Set(config.trustedOrigins);
  app.enableCors({
    // Allowlist explícita com credenciais; origem desconhecida simplesmente não recebe cabeçalhos CORS.
    origin: (origin, callback) => {
      callback(null, origin !== undefined && allowed.has(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['content-type', 'idempotency-key', REQUEST_ID_HEADER],
    exposedHeaders: [REQUEST_ID_HEADER],
    maxAge: 600,
  });

  const auth = app.get<Auth>(AUTH);
  http.use(
    '/api/auth',
    authOriginCheck([...config.trustedOrigins, new URL(config.publicUrl).origin]),
  );
  http.all('/api/auth/{*splat}', toNodeHandler(auth));

  // URLs assinadas do driver local de mídia: fora de /api/v1, como um host de storage externo (sem sessão,
  // sem parser JSON e sem CSRF; o token assinado é a única autorização).
  const storage = app.get<ObjectStoragePort>(OBJECT_STORAGE);
  if (storage instanceof LocalObjectStorage) {
    http.use(LOCAL_STORAGE_PATH, localStorageHandler(storage));
  }

  // Webhook da AbacatePay: corpo cru e segredo próprio, fora de /api/v1 (ADR 0018).
  http.post(
    '/api/webhooks/abacatepay',
    ...billingWebhookHandler(
      app.get<PaymentProviderPort>(PAYMENT_PROVIDER),
      app.get(BillingService),
    ),
  );

  http.use('/api/v1', jsonBodyParser());
  http.use('/api/v1', originCheck(config.trustedOrigins));
  app.setGlobalPrefix('api/v1');

  if (config.swaggerEnabled) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Bora Marca API')
        .setDescription(
          'Recursos de negócio em /api/v1. Autenticação em /api/auth/* (contrato do Better Auth, sessão por cookie).',
        )
        .setVersion('v1')
        .addCookieAuth('bora_marca.session_token')
        .build(),
    );
    SwaggerModule.setup('api/docs', app, document, {
      useGlobalPrefix: false,
      jsonDocumentUrl: 'api/docs/openapi.json',
    });
  }

  await app.init();
  return app;
}
