import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  AdminPlanPrice,
  CheckoutRequest,
  CheckoutResponse,
  PaidPlanCode,
  PlanOffer,
  SetPlanPrice,
} from '@bora-marca/contracts';

import { accountTypeNotAllowed, DomainError, notFound } from '../../common/errors.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { alreadySubscribed, notAManager } from '../plans/plan.errors.js';
import { EntitlementEvents } from '../plans/entitlement-events.js';
import { SubscriptionRepository } from '../plans/subscription.repository.js';
import { alreadyCancelling, billingUnavailable, notBilled, priceNotSet } from './billing.errors.js';
import { BillingRepository } from './billing.repository.js';
import {
  type BillingEvent,
  PAYMENT_PROVIDER,
  type PaymentProviderPort,
} from './payment-provider.port.js';

const PAID: readonly PaidPlanCode[] = ['professional_plus', 'professional_multi', 'customer_pro'];

function addMonth(from: Date): Date {
  const next = new Date(from);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return next;
}

/** Cobrança recorrente dos planos (ADR 0018): preço, checkout hospedado, eventos do provedor e cancelamento. */
@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @Inject(BillingRepository) private readonly repo: BillingRepository,
    @Inject(SubscriptionRepository) private readonly subscriptions: SubscriptionRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProviderPort,
    @Inject(EntitlementEvents) private readonly events: EntitlementEvents,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async offers(): Promise<PlanOffer[]> {
    const plans = (await this.repo.paidPlans()).filter((plan) =>
      PAID.includes(plan.code as PaidPlanCode),
    );
    const offers: PlanOffer[] = [];
    for (const plan of plans) {
      const price = await this.repo.activePrice(plan.id);
      offers.push({
        code: plan.code as PaidPlanCode,
        name: plan.name,
        audience: plan.audience,
        amountMinor: price?.amountMinor ?? null,
        currency: 'BRL',
        cycle: 'monthly',
      });
    }
    return offers.sort((a, b) => a.code.localeCompare(b.code));
  }

  async prices(): Promise<AdminPlanPrice[]> {
    return (await this.repo.prices()).map(({ price, code }) => ({
      id: price.id,
      planCode: code as PaidPlanCode,
      amountMinor: price.amountMinor,
      status: price.status,
      createdAt: price.createdAt.toISOString(),
    }));
  }

  /** Vale só para novas assinaturas: o preço de quem já assina fica no produto antigo do provedor. */
  async setPrice(actor: Actor, input: SetPlanPrice): Promise<{ id: string }> {
    return this.repo.transaction(async (tx) => {
      const found = await this.subscriptions.plan(input.planCode, tx);
      if (!found) throw notFound();
      await this.repo.replacePrice(found.id, input.amountMinor, actor.userId, tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'plan_price_changed',
          targetType: 'plan',
          targetId: found.id,
        },
        tx,
      );
      return { id: found.id };
    });
  }

  async checkout(actor: Actor, input: CheckoutRequest): Promise<CheckoutResponse> {
    const plan = await this.subscriptions.plan(input.planCode);
    if (!plan) throw notFound();
    let businessId: string | null = null;
    // O plano de cliente não serve a quem atende; o profissional exige um negócio administrado.
    if (plan.audience === 'customer' && (await this.repo.isProfessional(actor.userId))) {
      throw accountTypeNotAllowed('customer');
    }
    if (input.businessSlug) {
      const business = await this.subscriptions.managedBusiness(input.businessSlug, actor.userId);
      if (!business) throw notAManager();
      businessId = business.id;
    }
    const price = await this.repo.activePrice(plan.id);
    if (!price) throw priceNotSet();

    const now = new Date();
    const live = await this.subscriptions.liveFor(actor.userId, now);
    // Um plano por negócio; o Plus 3 já cobre os outros do mesmo dono.
    if (
      live.some((row) =>
        businessId === null
          ? row.subscription.planId === plan.id
          : row.subscription.businessId === businessId || row.code === 'professional_multi',
      )
    ) {
      throw alreadySubscribed();
    }

    const pending = await this.repo.pendingCheckout(actor.userId, plan.id, businessId);
    if (pending) return { url: pending.url };

    try {
      let productId = price.providerProductId;
      if (!productId) {
        productId = await this.provider.createMonthlyProduct({
          externalId: price.id,
          name: plan.name,
          amountMinor: price.amountMinor,
        });
        await this.repo.setProviderProduct(price.id, productId);
      }
      let customerId = await this.repo.providerCustomer(actor.userId);
      if (!customerId) {
        customerId = await this.provider.ensureCustomer({
          email: actor.email,
          name: actor.name || null,
          userId: actor.userId,
        });
        await this.repo.saveProviderCustomer(actor.userId, customerId);
      }
      const externalId = randomUUID();
      const back = `${this.config.webUrl}/account/plan`;
      const created = await this.provider.createSubscriptionCheckout({
        externalId,
        customerId,
        productId,
        returnUrl: back,
        completionUrl: `${back}?checkout=done`,
        metadata: { checkoutId: externalId, planCode: input.planCode },
      });
      const row = await this.repo.insertCheckout({
        id: externalId,
        userId: actor.userId,
        planId: plan.id,
        businessId,
        planPriceId: price.id,
        providerCheckoutId: created.checkoutId,
        url: created.url,
      });
      if (!row) {
        const existing = await this.repo.pendingCheckout(actor.userId, plan.id, businessId);
        if (existing) return { url: existing.url };
        throw billingUnavailable();
      }
      return { url: row.url };
    } catch (error) {
      if (error instanceof DomainError) throw error;
      this.logger.warn(`checkout falhou: ${error instanceof Error ? error.message : 'erro'}`);
      throw billingUnavailable();
    }
  }

  /** Pede o cancelamento: o direito segue até o fim do período já pago e não renova. */
  async cancel(actor: Actor, id: string): Promise<{ id: string }> {
    const row = await this.repo.transaction((tx) => this.subscriptions.lock(id, tx));
    if (!row || row.userId !== actor.userId) throw notFound();
    if (!row.providerSubscriptionId) throw notBilled();
    if (row.cancelRequestedAt) throw alreadyCancelling();
    try {
      await this.provider.cancelSubscription(row.providerSubscriptionId);
    } catch (error) {
      this.logger.warn(`cancelamento falhou: ${error instanceof Error ? error.message : 'erro'}`);
      throw billingUnavailable();
    }
    await this.repo.transaction(async (tx) => {
      const fresh = await this.subscriptions.lock(id, tx);
      if (fresh) await this.repo.patchSubscription(fresh, { cancelRequestedAt: new Date() }, tx);
    });
    return { id };
  }

  /** Aplica um evento do provedor. Reenvio do mesmo evento não tem efeito. */
  async apply(event: BillingEvent, now = new Date()): Promise<string> {
    return this.repo.transaction(async (tx) => {
      if (!(await this.repo.recordEvent(event.id, event.kind, tx))) return 'duplicate';
      const outcome = await this.applyOnce(event, now, tx);
      await this.repo.setOutcome(event.id, outcome, tx);
      return outcome;
    });
  }

  private async applyOnce(
    event: BillingEvent,
    now: Date,
    tx: Parameters<BillingRepository['byProviderId']>[1],
  ): Promise<string> {
    if (event.kind === 'ignored') return 'ignored';
    if (!event.providerSubscriptionId && event.kind !== 'activated') return 'unknown_subscription';

    if (event.kind === 'activated') {
      const checkout = event.externalId
        ? await this.repo.checkoutByExternalId(event.externalId, tx)
        : undefined;
      if (!checkout) return 'unknown_checkout';
      if (event.providerSubscriptionId) {
        const already = await this.repo.byProviderId(event.providerSubscriptionId, tx);
        if (already) return 'duplicate';
      }
      for (const gone of await this.subscriptions.expireOverdue(now, tx)) {
        await this.events.emit('expired', gone, tx);
      }
      const created = await this.subscriptions.insert(
        {
          userId: checkout.userId,
          planId: checkout.planId,
          audience: checkout.businessId ? 'professional' : 'customer',
          businessId: checkout.businessId,
          status: 'active',
          source: 'paid',
          startsAt: now,
          currentPeriodStart: now,
          currentPeriodEnd:
            event.periodEnd && event.periodEnd > now ? event.periodEnd : addMonth(now),
          providerSubscriptionId: event.providerSubscriptionId,
          providerCheckoutId: checkout.providerCheckoutId,
          planPriceId: checkout.planPriceId,
        },
        tx,
      );
      if (created) await this.events.emit('activated', created, tx);
      await this.repo.completeCheckout(checkout.id, tx);
      // Já existe outro plano vigente para o titular: a cobrança foi feita e precisa de revisão manual.
      return created ? 'activated' : 'needs_review';
    }

    const row = await this.repo.byProviderId(event.providerSubscriptionId ?? '', tx);
    if (!row) return 'unknown_subscription';
    if (event.kind === 'renewed') {
      const base = row.currentPeriodEnd > now ? row.currentPeriodEnd : now;
      const end = event.periodEnd && event.periodEnd > base ? event.periodEnd : addMonth(base);
      await this.events.emit('renewed', { ...row, version: row.version + 1 }, tx);
      await this.repo.patchSubscription(
        row,
        {
          status: 'active',
          currentPeriodStart: base,
          currentPeriodEnd: end,
          paymentFailedAt: null,
        },
        tx,
      );
      return 'renewed';
    }
    if (event.kind === 'payment_failed') {
      await this.repo.patchSubscription(row, { paymentFailedAt: now }, tx);
      return 'payment_failed';
    }
    await this.repo.patchSubscription(row, { cancelRequestedAt: row.cancelRequestedAt ?? now }, tx);
    return 'cancelled';
  }
}
