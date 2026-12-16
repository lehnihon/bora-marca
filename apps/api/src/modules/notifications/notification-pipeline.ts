import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';

import { DeliveryProcessor } from './delivery-processor.js';
import { NotificationsRepository } from './notifications.repository.js';
import { OutboxDispatcher } from './outbox-dispatcher.js';
import { PIPELINE_QUEUE, type PipelineQueue } from './queue/pipeline-queue.js';
import { type Sweep, SWEEPS } from './sweep.js';

/**
 * Executa outbox e entregas; o banco é a fonte de verdade, com lease. `inline` (só local): `kick` roda tudo no
 * próprio processo, sem reproduzir semântica distribuída. `bullmq`: `kick` enfileira uma varredura e o worker
 * distribui uma entrega por job.
 */
@Injectable()
export class NotificationPipeline implements OnApplicationShutdown {
  private readonly logger = new Logger('Notifications');
  private readonly running = new Set<Promise<void>>();

  constructor(
    @Inject(OutboxDispatcher) private readonly dispatcher: OutboxDispatcher,
    @Inject(DeliveryProcessor) private readonly processor: DeliveryProcessor,
    @Inject(SWEEPS) private readonly sweeps: readonly Sweep[],
    @Inject(NotificationsRepository) private readonly repo: NotificationsRepository,
    @Inject(PIPELINE_QUEUE) private readonly queue: PipelineQueue | null,
  ) {}

  /** Tudo neste processo. */
  async run(now = new Date()): Promise<void> {
    await this.processor.process(await this.prepare(now));
  }

  /** Um job `scan`: tarefas de tempo, outbox e um job por entrega vencida. */
  async scan(now = new Date()): Promise<void> {
    const due = await this.repo.dueDeliveryIds(await this.prepare(now));
    if (due.length > 0) await this.queue?.enqueueDeliveries(due);
  }

  kick(): void {
    const job = new Promise<void>((resolve) => {
      setImmediate(resolve);
    })
      .then(() => (this.queue ? this.queue.requestScan() : this.run()))
      .catch((error: unknown) => {
        this.logger.error(`run failed: ${error instanceof Error ? error.name : 'unknown'}`);
      })
      .finally(() => {
        this.running.delete(job);
      });
    this.running.add(job);
  }

  /**
   * Devolve a hora em que o outbox foi lido, que também vale para o envio: as tarefas acabaram de gravar fatos e
   * a hora de antes delas os deixaria, ou deixaria as entregas criadas agora, para a próxima rodada.
   */
  private async prepare(now: Date): Promise<Date> {
    for (const sweep of this.sweeps) await sweep.run(now);
    const at = new Date(Math.max(now.getTime(), Date.now()));
    await this.dispatcher.dispatch(at);
    return at;
  }

  async drain(): Promise<void> {
    while (this.running.size > 0) await Promise.all([...this.running]);
  }

  /** Não fecha o pool com envio em andamento. */
  onApplicationShutdown(): Promise<void> {
    return this.drain();
  }
}
