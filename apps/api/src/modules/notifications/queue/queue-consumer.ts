import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { type Job, Worker } from 'bullmq';
import { Redis } from 'ioredis';

import { APP_CONFIG, type AppConfig } from '../../../config/env.js';
import { DeliveryProcessor } from '../delivery-processor.js';
import { NotificationPipeline } from '../notification-pipeline.js';
import {
  BullMqPipelineQueue,
  type DeliverJob,
  PIPELINE_QUEUE,
  type PipelineQueue,
  QUEUE_NAME,
} from './pipeline-queue.js';

const SCAN_EVERY_MS = 5000;
const CONCURRENCY = 5;

/** Consumidor do worker. O lease no banco garante que job repetido não envia duas vezes. */
@Injectable()
export class QueueConsumer implements OnModuleDestroy {
  private readonly logger = new Logger('QueueConsumer');
  private worker: Worker | undefined;
  private connection: Redis | undefined;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(PIPELINE_QUEUE) private readonly queue: PipelineQueue | null,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
    @Inject(DeliveryProcessor) private readonly processor: DeliveryProcessor,
  ) {}

  async start(): Promise<void> {
    const settings = this.config.queue;
    if (settings.driver !== 'bullmq' || !(this.queue instanceof BullMqPipelineQueue)) {
      throw new Error('queue consumer requires the bullmq driver');
    }
    this.connection = new Redis(settings.redisUrl, { maxRetriesPerRequest: null });
    this.worker = new Worker(QUEUE_NAME, (job) => this.handle(job), {
      connection: this.connection,
      prefix: settings.prefix,
      concurrency: CONCURRENCY,
    });
    // Sem o payload nem a mensagem do provedor.
    this.worker.on('failed', (job) => {
      this.logger.error(`job ${job?.name ?? 'unknown'} failed`);
    });
    this.worker.on('error', () => {
      this.logger.error('redis unavailable');
    });
    await this.worker.waitUntilReady();
    await this.queue.queue.upsertJobScheduler(
      'periodic-scan',
      { every: SCAN_EVERY_MS },
      { name: 'scan', opts: { removeOnComplete: true, removeOnFail: { count: 100 } } },
    );
  }

  private async handle(job: Job): Promise<void> {
    if (job.name === 'deliver') {
      await this.processor.processOne((job.data as DeliverJob).deliveryId);
      return;
    }
    await this.pipeline.scan();
  }

  /** A conexão com o Redis está pronta para consumir. */
  isConnected(): boolean {
    return this.connection?.status === 'ready';
  }

  async onModuleDestroy(): Promise<void> {
    // Com o Redis fora, esperar o encerramento limpo travaria o processo; o lease cobre o que sobrar.
    if (this.connection?.status === 'ready') await this.worker?.close();
    else void this.worker?.close(true).catch(() => undefined);
    this.connection?.disconnect();
  }
}
