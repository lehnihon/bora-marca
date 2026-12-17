import { randomUUID } from 'node:crypto';

import type {
  BillingEvent,
  PaymentProviderPort,
  SubscriptionCheckoutInput,
  WebhookRequest,
} from './payment-provider.port.js';

export const MEMORY_WEBHOOK_SECRET = 'memory-webhook-secret-with-32-characters!';

/** Ambiente local e testes: não fala com ninguém. O corpo do webhook já é um `BillingEvent` em JSON. */
export class MemoryPaymentProvider implements PaymentProviderPort {
  readonly checkouts: SubscriptionCheckoutInput[] = [];
  readonly products: { id: string; amountMinor: number }[] = [];
  readonly cancelled: string[] = [];
  failNext = false;

  private maybeFail(): void {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('provider down');
    }
  }

  ensureCustomer(input: { userId: string }): Promise<string> {
    this.maybeFail();
    return Promise.resolve(`cust_${input.userId}`);
  }

  createMonthlyProduct(input: { amountMinor: number }): Promise<string> {
    this.maybeFail();
    const id = `prod_${randomUUID()}`;
    this.products.push({ id, amountMinor: input.amountMinor });
    return Promise.resolve(id);
  }

  createSubscriptionCheckout(
    input: SubscriptionCheckoutInput,
  ): Promise<{ checkoutId: string; url: string }> {
    this.maybeFail();
    this.checkouts.push(input);
    const checkoutId = `bill_${randomUUID()}`;
    return Promise.resolve({ checkoutId, url: `https://pay.example.test/${checkoutId}` });
  }

  cancelSubscription(providerSubscriptionId: string): Promise<void> {
    this.maybeFail();
    this.cancelled.push(providerSubscriptionId);
    return Promise.resolve();
  }

  getSubscription(): Promise<{ status: 'active'; periodEnd: Date | null }> {
    return Promise.resolve({ status: 'active', periodEnd: null });
  }

  verifyWebhook(request: WebhookRequest): BillingEvent | null {
    if (request.headers['x-webhook-secret'] !== MEMORY_WEBHOOK_SECRET) return null;
    try {
      const raw = JSON.parse(request.rawBody.toString('utf8')) as Record<string, unknown>;
      const periodEnd = typeof raw.periodEnd === 'string' ? new Date(raw.periodEnd) : null;
      return {
        id: String(raw.id),
        kind: raw.kind as BillingEvent['kind'],
        providerSubscriptionId: (raw.providerSubscriptionId as string | null | undefined) ?? null,
        externalId: (raw.externalId as string | null | undefined) ?? null,
        providerCheckoutId: (raw.providerCheckoutId as string | null | undefined) ?? null,
        periodEnd,
      };
    } catch {
      return null;
    }
  }
}
