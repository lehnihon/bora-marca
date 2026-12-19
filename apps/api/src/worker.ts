import 'reflect-metadata';

import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { ConfigError, loadConfig } from './config/env.js';
import { CoreModule } from './core.module.js';
import { DatabaseHealth } from './database/health.js';
import { NotificationPipeline } from './modules/notifications/notification-pipeline.js';
import { QueueConsumer } from './modules/notifications/queue/queue-consumer.js';
import { beat, HEARTBEAT_EVERY_MS } from './worker-heartbeat.js';

const logger = new Logger('Worker');

/**
 * Entrypoint do worker (sem servidor HTTP). Compartilha o CoreModule com a API. Com `bullmq` consome a fila; com
 * `inline` (só local) despacha a outbox e as entregas em intervalo. Nos dois, o lease fica no banco.
 */
try {
  const config = loadConfig();

  @Module({ imports: [CoreModule.forRoot(config)] })
  class WorkerModule {}

  const app = await NestFactory.createApplicationContext(WorkerModule, { abortOnError: false });
  app.enableShutdownHooks();
  if (config.queue.driver === 'bullmq') {
    await app.get(QueueConsumer).start();
  } else {
    const pipeline = app.get(NotificationPipeline);
    setInterval(() => {
      pipeline.kick();
    }, 5000);
  }
  const heartbeat = process.env.WORKER_HEARTBEAT_FILE;
  if (heartbeat) {
    const database = app.get(DatabaseHealth);
    const checks = [
      () => database.isReachable(),
      () => config.queue.driver !== 'bullmq' || app.get(QueueConsumer).isConnected(),
    ];
    const tick = () =>
      void beat(heartbeat, checks).catch(() => {
        logger.error('heartbeat failed');
      });
    tick();
    setInterval(tick, HEARTBEAT_EVERY_MS);
  }
  logger.log(`Worker pronto (APP_ENV=${config.appEnv}, fila ${config.queue.driver}).`);
} catch (error) {
  logger.error(
    error instanceof ConfigError
      ? error.message
      : `Falha no startup: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
