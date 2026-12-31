import { Inject, Injectable } from '@nestjs/common';
import { CREDIT_LIMIT, type CreditAdjustment, type CreditBalance } from '@bora-marca/contracts';

import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { GamificationService } from '../gamification/gamification.service.js';
import { SubscriptionRepository } from '../plans/subscription.repository.js';
import { balanceFull, insufficientCredits, unknownAccount } from './credit.errors.js';
import { CreditRepository } from './credit.repository.js';

type CreditAction =
  | { type: 'quote_request'; serviceRequestId: string }
  | { type: 'promotion_publish'; promotionPostId: string };

/** Mês-calendário UTC, que identifica a recarga. */
const month = (now: Date) => {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const label = start.toISOString().slice(0, 7);
  return { key: `month:${label}`, label, start, end };
};

/** Ordem do nível Ouro. */
const GOLD_LEVEL = 3;

/**
 * Saldo único de créditos de ação (ADR 0013). Os lotes devidos (inicial, níveis e recarga do mês) são
 * criados antes de qualquer leitura ou consumo, sob uma trava por usuário.
 */
@Injectable()
export class CreditService {
  constructor(
    @Inject(CreditRepository) private readonly repo: CreditRepository,
    @Inject(GamificationService) private readonly gamification: GamificationService,
    @Inject(SubscriptionRepository) private readonly plans: SubscriptionRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  lock(userId: string, tx: DbOrTx): Promise<void> {
    return this.gamification.lock(userId, tx);
  }

  mine(actor: Actor): Promise<CreditBalance> {
    return this.repo.transaction((tx) => this.refresh(actor.userId, tx));
  }

  /** Debita 1 crédito na transação da própria ação: se ela falhar, nada é consumido. */
  async consume(userId: string, action: CreditAction, tx: DbOrTx): Promise<void> {
    await this.refresh(userId, tx);
    const grant = await this.repo.oldestAvailable(userId, tx);
    if (!grant) throw insufficientCredits();
    await this.repo.consume(
      grant,
      {
        grantId: grant.id,
        userId,
        actionType: action.type,
        serviceRequestId: action.type === 'quote_request' ? action.serviceRequestId : null,
        promotionPostId: action.type === 'promotion_publish' ? action.promotionPostId : null,
      },
      tx,
    );
  }

  async adjust(actor: Actor, input: CreditAdjustment, key: string): Promise<CreditBalance> {
    return this.repo.transaction(async (tx) => {
      const holder = await this.repo.userByEmail(input.userEmail, tx);
      if (!holder) throw unknownAccount();
      const current = await this.refresh(holder.id, tx);
      const sourceEventKey = `admin:${key}`;
      // Repetir a mesma chave não concede nem revoga de novo.
      if ((await this.repo.keys(holder.id, tx)).has(sourceEventKey)) return current;
      let quantity = 0;
      if (input.operation === 'grant') {
        quantity = Math.min(input.quantity, CREDIT_LIMIT - current.balance);
        if (quantity <= 0) throw balanceFull();
      } else {
        await this.repo.revokeUnused(holder.id, tx);
      }
      await this.repo.grant(
        {
          userId: holder.id,
          source: 'admin_adjustment',
          quantity,
          grantedByUserId: actor.userId,
          reason: input.reason,
          sourceEventKey,
        },
        tx,
      );
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: input.operation === 'grant' ? 'credits_granted' : 'credits_revoked',
          targetType: 'user',
          targetId: holder.id,
        },
        tx,
      );
      return this.refresh(holder.id, tx);
    });
  }

  /** Cria os lotes devidos e devolve o saldo. */
  async refresh(userId: string, tx: DbOrTx): Promise<CreditBalance> {
    await this.gamification.sync(userId, tx);
    const now = new Date();
    const period = month(now);
    const keys = await this.repo.keys(userId, tx);
    let balance = await this.repo.balance(userId, tx);
    const add = async (
      key: string,
      amount: number,
      values: {
        source: 'free_initial' | 'level_up' | 'free_monthly' | 'level_monthly' | 'paid_monthly';
      } & Partial<{
        levelId: string;
        referenceSubscriptionId: string;
        periodStart: Date;
        periodEnd: Date;
      }>,
    ) => {
      if (keys.has(key)) return;
      // O excedente é descartado: a origem fica registrada, sem crédito pendente.
      const quantity = Math.max(0, Math.min(amount, CREDIT_LIMIT - balance));
      await this.repo.grant({ ...values, userId, quantity, sourceEventKey: key }, tx);
      balance += quantity;
    };

    await add('free_initial', 1, { source: 'free_initial' });
    for (const level of await this.repo.levelBonuses(userId, tx)) {
      await add(`level:${level.levelId}`, level.bonus, {
        source: 'level_up',
        levelId: level.levelId,
      });
    }
    // Só o cliente tem entrada mensal sem plano: 1, e mais 1 a partir do Ouro (ADR 0029).
    const customer = (await this.repo.accountType(userId, tx)) === 'customer';
    if (customer) {
      await add(`monthly:${period.label}`, 1, { source: 'free_monthly' });
      if ((await this.repo.levelOrder(userId, tx)) >= GOLD_LEVEL) {
        await add(`gold:${period.label}`, 1, { source: 'level_monthly' });
      }
    }
    // Dois planos pagos não somam: vale a primeira concessão vigente.
    const [paid] = await this.plans.liveFor(userId, now, tx);
    if (paid) {
      const quota = await this.plans.feature(paid.code, 'monthly_credit_quota', tx);
      await add(period.key, quota ?? 0, {
        source: 'paid_monthly',
        referenceSubscriptionId: paid.subscription.id,
        periodStart: period.start,
        periodEnd: period.end,
      });
    }
    return {
      balance,
      limit: CREDIT_LIMIT,
      nextRechargeAt: customer || paid ? period.end.toISOString() : null,
    };
  }

  /** Recarrega assinantes que não abriram o app no mês. */
  async recharge(now: Date): Promise<void> {
    for (const userId of await this.repo.awaitingRecharge(now, month(now).key)) {
      await this.repo.transaction((tx) => this.refresh(userId, tx));
    }
  }
}
