import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';

import { DeliveryProcessor } from './delivery-processor.js';
import { OutboxDispatcher } from './outbox-dispatcher.js';
import { type Sweep, SWEEPS } from './sweep.js';

/**
 * Executa outbox e entregas. Local: `kick` roda logo após o commit, na própria instância, sem Redis (não
 * reproduz semântica distribuída). O worker chama `run` em intervalo; o banco é a fonte de verdade, com lease.
 */
@Injectable()
export class NotificationPipeline implements OnApplicationShutdown {
  private readonly logger = new Logger('Notifications');
  private readonly running = new Set<Promise<void>>();

  constructor(
    @Inject(OutboxDispatcher) private readonly dispatcher: OutboxDispatcher,
    @Inject(DeliveryProcessor) private readonly processor: DeliveryProcessor,
    @Inject(SWEEPS) private readonly sweeps: readonly Sweep[],
  ) {}

  async run(now = new Date()): Promise<void> {
    for (const sweep of this.sweeps) await sweep.run(now);
    await this.dispatcher.dispatch(now);
    await this.processor.process(now);
  }

  kick(): void {
    const job = new Promise<void>((resolve) => {
      setImmediate(resolve);
    })
      .then(() => this.run())
      .catch((error: unknown) => {
        this.logger.error(`run failed: ${error instanceof Error ? error.name : 'unknown'}`);
      })
      .finally(() => {
        this.running.delete(job);
      });
    this.running.add(job);
  }

  async drain(): Promise<void> {
    while (this.running.size > 0) await Promise.all([...this.running]);
  }

  /** Não fecha o pool com envio em andamento. */
  onApplicationShutdown(): Promise<void> {
    return this.drain();
  }
}
