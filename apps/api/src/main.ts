import 'reflect-metadata';

import { Logger } from '@nestjs/common';

import { ConfigError, loadConfig } from './config/env.js';
import { createHttpApp } from './http-app.js';
import { NotificationPipeline } from './modules/notifications/notification-pipeline.js';

const logger = new Logger('Bootstrap');

try {
  const config = loadConfig();
  const app = await createHttpApp(config);
  app.enableShutdownHooks();
  await app.listen(config.port);
  // Com `inline` não há worker: a própria API expira pedidos e envia o que venceu.
  if (config.queue.driver === 'inline') {
    const pipeline = app.get(NotificationPipeline);
    setInterval(() => {
      pipeline.kick();
    }, 30_000).unref();
  }
  logger.log(
    `API em ${config.publicUrl} (APP_ENV=${config.appEnv}); Swagger ${config.swaggerEnabled ? 'em /api/docs' : 'desabilitado'}.`,
  );
} catch (error) {
  logger.error(
    error instanceof ConfigError
      ? error.message
      : `Falha no startup: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
