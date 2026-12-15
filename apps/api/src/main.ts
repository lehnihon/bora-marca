import 'reflect-metadata';

import { Logger } from '@nestjs/common';

import { ConfigError, loadConfig } from './config/env.js';
import { createHttpApp } from './http-app.js';

const logger = new Logger('Bootstrap');

try {
  const config = loadConfig();
  const app = await createHttpApp(config);
  app.enableShutdownHooks();
  await app.listen(config.port);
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
