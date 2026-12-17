import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, gt, isNotNull, lte } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { subscriptions } from '../../database/schema/index.js';
import type { Sweep } from '../notifications/sweep.js';
import { SubscriptionRepository } from '../plans/subscription.repository.js';
import { BillingRepository } from './billing.repository.js';
import { PAYMENT_PROVIDER, type PaymentProviderPort } from './payment-provider.port.js';

const DAY = 86_400_000;

/**
 * Confere com o provedor as assinaturas pagas perto do fim do período, para corrigir webhook perdido.
 * Só estende o período ou registra o cancelamento; nunca cria nem encerra direito sozinha.
 */
@Injectable()
export class BillingReconcileSweep implements Sweep {
  private readonly logger = new Logger(BillingReconcileSweep.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(BillingRepository) private readonly repo: BillingRepository,
    @Inject(SubscriptionRepository) private readonly subscriptions: SubscriptionRepository,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProviderPort,
  ) {}

  async run(now: Date): Promise<void> {
    const due = await this.db
      .select()
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.source, 'paid'),
          eq(subscriptions.status, 'active'),
          isNotNull(subscriptions.providerSubscriptionId),
          gt(subscriptions.currentPeriodEnd, new Date(now.getTime() - 3 * DAY)),
          lte(subscriptions.currentPeriodEnd, new Date(now.getTime() + DAY)),
        ),
      )
      .limit(200);
    for (const row of due) {
      try {
        const remote = await this.provider.getSubscription(row.providerSubscriptionId ?? '');
        await this.repo.transaction(async (tx) => {
          const fresh = await this.subscriptions.lock(row.id, tx);
          if (!fresh) return;
          if (remote.status === 'cancelled' && !fresh.cancelRequestedAt) {
            await this.repo.patchSubscription(fresh, { cancelRequestedAt: now }, tx);
          } else if (
            remote.status === 'active' &&
            remote.periodEnd &&
            remote.periodEnd > fresh.currentPeriodEnd
          ) {
            await this.repo.patchSubscription(
              fresh,
              {
                currentPeriodStart: fresh.currentPeriodEnd,
                currentPeriodEnd: remote.periodEnd,
                paymentFailedAt: null,
              },
              tx,
            );
          }
        });
      } catch (error) {
        this.logger.warn(
          `reconciliação falhou para uma assinatura: ${error instanceof Error ? error.message : 'erro'}`,
        );
      }
    }
  }
}
