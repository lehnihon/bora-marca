import 'reflect-metadata';

import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { ConfigError, loadConfig } from './config/env.js';
import { CoreModule } from './core.module.js';

const logger = new Logger('Worker');

/**
 * Entrypoint do worker (sem servidor HTTP). Compartilha o CoreModule com a API; consumers BullMQ, outbox e
 * retries chegam com a TASK-007. Até lá, sobe o contexto, valida a configuração e aguarda sinal de término.
 */
try {
  const config = loadConfig();

  @Module({ imports: [CoreModule.forRoot(config)] })
  class WorkerModule {}

  const app = await NestFactory.createApplicationContext(WorkerModule, { abortOnError: false });
  app.enableShutdownHooks();
  logger.log(
    `Worker pronto (APP_ENV=${config.appEnv}); nenhum consumer registrado até a TASK-007.`,
  );
} catch (error) {
  logger.error(
    error instanceof ConfigError
      ? error.message
      : `Falha no startup: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
