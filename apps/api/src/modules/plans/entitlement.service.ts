import { Inject, Injectable } from '@nestjs/common';
import type { MyPlan } from '@bora-marca/contracts';

import type { DbOrTx } from '../../database/client.js';
import type { Actor } from '../authz/actor.js';
import { businessLimit, catalogLimit } from './plan.errors.js';
import { SubscriptionRepository } from './subscription.repository.js';

type LiveRow = Awaited<ReturnType<SubscriptionRepository['liveFor']>>[number];

/** Estado de cobrança de um plano vigente, para a tela mostrar o que cabe fazer. */
const billing = (row: LiveRow) => ({
  subscriptionId: row.subscription.id,
  billed: row.subscription.providerSubscriptionId !== null,
  cancelRequested: row.subscription.cancelRequestedAt !== null,
  paymentFailed: row.subscription.paymentFailedAt !== null,
});

/** Único lugar que decide o que um plano vigente libera. */
@Injectable()
export class EntitlementService {
  constructor(@Inject(SubscriptionRepository) private readonly repo: SubscriptionRepository) {}

  async assertCanPublish(businessId: string, itemId: string | null, tx: DbOrTx): Promise<void> {
    const published = await this.repo.publishedItems(businessId, itemId, tx);
    const paid = await this.repo.professionalAmong([businessId], new Date(), tx);
    // Plus e Plus 3 têm os mesmos recursos por negócio.
    const code = paid.has(businessId) ? 'professional_plus' : 'free';
    const limit = await this.repo.feature(code, 'catalog_item_limit', tx);
    if (limit !== null && published >= limit) throw catalogLimit(limit);
  }

  /** O maior limite entre os planos vigentes da conta; sem plano, o do gratuito (ADR 0029). */
  async assertCanAddBusiness(userId: string, tx: DbOrTx): Promise<void> {
    await this.repo.lockOwner(userId, tx);
    const rows = await this.repo.liveFor(userId, new Date(), tx);
    const limits = await Promise.all(
      ['free', ...rows.map((row) => row.code)].map((code) =>
        this.repo.feature(code, 'business_limit', tx),
      ),
    );
    const limit = Math.max(1, ...limits.map((value) => value ?? 0));
    if ((await this.repo.businessCount(userId, tx)) >= limit) throw businessLimit(limit);
  }

  /** Mídias de apresentação do perfil (logo, capa e galeria) conforme o plano vigente. */
  async photoLimit(businessId: string): Promise<number> {
    const code = (await this.isProfessional(businessId)) ? 'professional_plus' : 'free';
    const base = (await this.repo.feature(code, 'profile_photo_limit')) ?? 5;
    return base + (await this.repo.activeBonus(businessId, new Date()));
  }

  /** Negócios, entre os informados, com plano profissional vigente. */
  professionalAmong(businessIds: readonly string[]): Promise<Set<string>> {
    return this.repo.professionalAmong(businessIds, new Date());
  }

  async isProfessional(businessId: string): Promise<boolean> {
    return (await this.repo.professionalAmong([businessId], new Date())).has(businessId);
  }

  /** Quem recebe pedido aberto antes dos demais, e com quanta antecedência (ADR 0010). */
  async quoteLead(businessIds: readonly string[]) {
    const priority = await this.repo.professionalAmong(businessIds, new Date());
    const minutes = await this.repo.feature('professional_plus', 'quote_lead_early_access_minutes');
    return { priority, delayMs: (minutes ?? 0) * 60_000 };
  }

  /** Multiplicador de busca por negócio; aplicado depois dos filtros e do score orgânico. */
  async searchWeights(businessIds: readonly string[]): Promise<ReadonlyMap<string, number>> {
    const paid = await this.repo.professionalAmong(businessIds, new Date());
    if (paid.size === 0) return new Map();
    const weight =
      1 + ((await this.repo.feature('professional_plus', 'search_ranking_weight')) ?? 0);
    return new Map([...paid].map((id) => [id, weight]));
  }

  async mine(actor: Actor): Promise<MyPlan> {
    const rows = await this.repo.liveFor(actor.userId, new Date());
    const customer = rows.find((row) => row.code === 'customer_pro');
    // Vários planos pagos não somam recarga (ADR 0013).
    const quota = rows.length
      ? await this.repo.feature(rows[0]?.code ?? 'free', 'monthly_credit_quota')
      : 0;
    return {
      customerPro: customer
        ? { endsAt: customer.subscription.currentPeriodEnd.toISOString(), ...billing(customer) }
        : null,
      professional: rows.flatMap((row) =>
        row.businessName
          ? [
              {
                planCode: row.code as 'professional_plus' | 'professional_multi',
                businessName: row.businessName,
                endsAt: row.subscription.currentPeriodEnd.toISOString(),
                ...billing(row),
              },
            ]
          : [],
      ),
      monthlyCreditQuota: quota ?? 0,
    };
  }
}
