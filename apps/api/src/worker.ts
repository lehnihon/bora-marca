import 'reflect-metadata';

import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { ConfigError, loadConfig } from './config/env.js';
import { CoreModule } from './core.module.js';
import { NotificationPipeline } from './modules/notifications/notification-pipeline.js';

const logger = new Logger('Worker');

/**
 * Entrypoint do worker (sem servidor HTTP). Compartilha o CoreModule com a API e despacha a outbox e as entregas
 * em intervalo, com lease no banco. O adapter BullMQ exigido para release ainda não existe (TASK-007).
 */
try {
  const config = loadConfig();

  @Module({ imports: [CoreModule.forRoot(config)] })
  class WorkerModule {}

  const app = await NestFactory.createApplicationContext(WorkerModule, { abortOnError: false });
  app.enableShutdownHooks();
  const pipeline = app.get(NotificationPipeline);
  setInterval(() => {
    pipeline.kick();
  }, 5000);
  logger.log(`Worker pronto (APP_ENV=${config.appEnv}).`);
} catch (error) {
  logger.error(
    error instanceof ConfigError
      ? error.message
      : `Falha no startup: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
