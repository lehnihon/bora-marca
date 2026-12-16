import { Inject, Injectable } from '@nestjs/common';
import type { AdminSubscription, GrantSubscription } from '@bora-marca/contracts';

import { notFound } from '../../common/errors.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import {
  alreadySubscribed,
  notAManager,
  subscriptionClosed,
  unknownHolder,
} from './plan.errors.js';
import { SubscriptionRepository } from './subscription.repository.js';

const DAY = 86_400_000;

/** Concessões manuais e promocionais, sempre auditadas e sem qualquer cobrança. */
@Injectable()
export class SubscriptionService {
  constructor(
    @Inject(SubscriptionRepository) private readonly repo: SubscriptionRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async list(): Promise<AdminSubscription[]> {
    return (await this.repo.list(new Date())).map((row) => this.view(row));
  }

  async grant(actor: Actor, input: GrantSubscription): Promise<AdminSubscription> {
    const id = await this.repo.transaction(async (tx) => {
      const holder = await this.repo.userByEmail(input.userEmail, tx);
      if (!holder) throw unknownHolder();
      let businessId: string | null = null;
      if (input.businessSlug) {
        const business = await this.repo.managedBusiness(input.businessSlug, holder.id, tx);
        if (!business) throw notAManager();
        businessId = business.id;
      }
      const plan = await this.repo.plan(input.planCode, tx);
      if (!plan) throw notFound();
      const now = new Date();
      await this.repo.expireOverdue(now, tx);
      const row = await this.repo.insert(
        {
          userId: holder.id,
          planId: plan.id,
          audience: plan.audience,
          businessId,
          status: 'comped',
          source: input.source,
          startsAt: now,
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + input.days * DAY),
          grantedByUserId: actor.userId,
          grantReason: input.reason,
        },
        tx,
      );
      if (!row) throw alreadySubscribed();
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'subscription_granted',
          targetType: 'subscription',
          targetId: row.id,
        },
        tx,
      );
      return row.id;
    });
    const [row] = await this.repo.list(new Date(), id);
    if (!row) throw notFound();
    return this.view(row);
  }

  async cancel(actor: Actor, id: string, reason: string): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      const row = await this.repo.lock(id, tx);
      if (!row) throw notFound();
      if (row.status === 'cancelled' || row.status === 'expired') throw subscriptionClosed();
      await this.repo.cancel(row, reason, tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'subscription_cancelled',
          targetType: 'subscription',
          targetId: id,
        },
        tx,
      );
    });
    return { id };
  }

  private view(
    row: Awaited<ReturnType<SubscriptionRepository['list']>>[number],
  ): AdminSubscription {
    return {
      id: row.subscription.id,
      planCode: row.code as AdminSubscription['planCode'],
      userEmail: row.email,
      businessName: row.businessName,
      source: row.subscription.source,
      reason: row.subscription.grantReason,
      startsAt: row.subscription.startsAt.toISOString(),
      endsAt: row.subscription.currentPeriodEnd.toISOString(),
    };
  }
}
