import { Inject, Injectable } from '@nestjs/common';
import type { AdminSubscription, GrantPhotoBonus, GrantSubscription } from '@bora-marca/contracts';

import { notFound } from '../../common/errors.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { EntitlementEvents } from './entitlement-events.js';
import {
  alreadySubscribed,
  bonusLimit,
  notAManager,
  subscriptionClosed,
  unknownBusiness,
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
    @Inject(EntitlementEvents) private readonly events: EntitlementEvents,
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
      await this.expire(now, tx);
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
      await this.events.emit('activated', row, tx);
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
      await this.events.emit('cancelled', { ...row, version: row.version + 1 }, tx);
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

  /** Encerra o que já passou do fim e avisa quem depende disso (mídia pública Pro). */
  async expire(now: Date, tx: Parameters<SubscriptionRepository['expireOverdue']>[1]) {
    const expired = await this.repo.expireOverdue(now, tx);
    for (const row of expired) await this.events.emit('expired', row, tx);
    return expired.length;
  }

  /** Fotos extras temporárias de um negócio (até 2 por até 7 dias), com ator, motivo e auditoria. */
  async grantPhotoBonus(
    actor: Actor,
    input: GrantPhotoBonus,
  ): Promise<{ id: string; endsAt: string }> {
    return this.repo.transaction(async (tx) => {
      const business = await this.repo.businessBySlug(input.businessSlug, tx);
      if (!business) throw unknownBusiness();
      const now = new Date();
      // Trava por negócio: duas concessões simultâneas não passam do teto de 2.
      await this.repo.lockBusiness(business.id, tx);
      if ((await this.repo.activeBonus(business.id, now, tx)) + input.amount > 2) {
        throw bonusLimit();
      }
      const endsAt = new Date(now.getTime() + input.days * DAY);
      const row = await this.repo.insertGrant(
        {
          businessId: business.id,
          featureKey: 'profile_photo_bonus',
          amount: input.amount,
          startsAt: now,
          endsAt,
          grantedByUserId: actor.userId,
          reason: input.reason,
        },
        tx,
      );
      if (!row) throw alreadySubscribed();
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'entitlement_grant_created',
          targetType: 'entitlement_grant',
          targetId: row.id,
          after: { amount: input.amount, days: input.days },
          reason: input.reason,
        },
        tx,
      );
      return { id: row.id, endsAt: endsAt.toISOString() };
    });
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
