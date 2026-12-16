import type { OnApplicationShutdown } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { type JobsOptions, Queue } from 'bullmq';
import { Redis } from 'ioredis';

export const QUEUE_NAME = 'notifications';

/** Só identificadores viajam pelo Redis: destino e conteúdo ficam no PostgreSQL. */
export interface DeliverJob {
  readonly deliveryId: string;
}

const KEEP_FAILED = { removeOnComplete: true, removeOnFail: { count: 1000 } } as const;
const DELIVER: JobsOptions = {
  ...KEEP_FAILED,
  attempts: 5,
  backoff: { type: 'exponential', delay: 1000 },
};

/** Porta da fila. `null` no adapter `inline`, que executa no próprio processo. */
export interface PipelineQueue {
  /** Pede uma varredura de outbox e entregas vencidas. */
  requestScan(): Promise<void>;
  enqueueDeliveries(deliveryIds: readonly string[]): Promise<void>;
}

export const PIPELINE_QUEUE = Symbol('PIPELINE_QUEUE');

export class BullMqPipelineQueue implements PipelineQueue, OnApplicationShutdown {
  private readonly logger = new Logger('Queue');
  private readonly connection: Redis;
  readonly queue: Queue;

  constructor(redisUrl: string, prefix: string) {
    // Quem produz falha rápido: a varredura periódica do worker recupera o que não entrou.
    this.connection = new Redis(redisUrl, { maxRetriesPerRequest: 1 });
    this.connection.on('error', () => {
      this.logger.error('redis unavailable');
    });
    this.queue = new Queue(QUEUE_NAME, { connection: this.connection, prefix });
  }

  async requestScan(): Promise<void> {
    await this.queue.add('scan', {}, { ...KEEP_FAILED, deduplication: { id: 'scan' } });
  }

  async enqueueDeliveries(deliveryIds: readonly string[]): Promise<void> {
    await this.queue.addBulk(
      deliveryIds.map((deliveryId) => ({
        name: 'deliver',
        data: { deliveryId },
        opts: { ...DELIVER, deduplication: { id: deliveryId } },
      })),
    );
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.connection.status === 'ready') await this.queue.close();
    else void this.queue.close().catch(() => undefined);
    this.connection.disconnect();
  }
}
