import { Inject, Injectable } from '@nestjs/common';

import { PublicMediaPublisher } from '../media/public/public-media.publisher.js';
import type { Sweep } from '../notifications/sweep.js';
import { SubscriptionRepository } from './subscription.repository.js';
import { EntitlementEvents } from './entitlement-events.js';

/**
 * Marca como encerrados os planos vencidos, publica o evento de mudança e corrige mídia pública que ficou para
 * trás. A vigência já é decidida pela data; a varredura só alinha o estado e dispara quem depende dele.
 */
@Injectable()
export class EntitlementSweep implements Sweep {
  constructor(
    @Inject(SubscriptionRepository) private readonly repo: SubscriptionRepository,
    @Inject(EntitlementEvents) private readonly events: EntitlementEvents,
    @Inject(PublicMediaPublisher) private readonly publisher: PublicMediaPublisher,
  ) {}

  async run(now: Date): Promise<void> {
    await this.repo.transaction(async (tx) => {
      for (const row of await this.repo.expireOverdue(now, tx)) {
        await this.events.emit('expired', row, tx);
      }
    });
    await this.publisher.reconcile(now);
  }
}
