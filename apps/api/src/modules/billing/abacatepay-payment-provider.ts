import { createHmac, timingSafeEqual } from 'node:crypto';

import {
  type BillingEvent,
  type PaymentProviderPort,
  ProviderError,
  type SubscriptionCheckoutInput,
  type WebhookRequest,
} from './payment-provider.port.js';

const BASE_URL = 'https://api.abacatepay.com/v2';
const TIMEOUT_MS = 15_000;

interface Envelope<T> {
  readonly success?: boolean;
  readonly data?: T;
  readonly error?: unknown;
}

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

function equalText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export interface AbacatePaySettings {
  readonly apiKey: string;
  readonly webhookSecret: string;
  /** Chave pública publicada pela AbacatePay (usada como segredo do HMAC); sem ela só o segredo é conferido. */
  readonly webhookPublicKey: string | null;
}

/**
 * Adapter da AbacatePay API v2. A chave só viaja no header `Authorization`; erros devolvem uma mensagem genérica
 * (status e código), sem corpo de requisição, chave ou dado do cliente.
 * Os formatos de `data` dos eventos não são detalhados na documentação: validar com o payload real (TASK-033).
 */
export class AbacatePayPaymentProvider implements PaymentProviderPort {
  constructor(
    private readonly settings: AbacatePaySettings,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await this.fetcher(`${BASE_URL}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${this.settings.apiKey}`,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ProviderError('AbacatePay indisponível.');
    }
    const payload = (await response.json().catch(() => ({}))) as Envelope<T>;
    if (!response.ok || payload.success === false || payload.data === undefined) {
      throw new ProviderError(`AbacatePay recusou a chamada (HTTP ${String(response.status)}).`);
    }
    return payload.data;
  }

  async ensureCustomer(input: {
    email: string;
    name: string | null;
    userId: string;
  }): Promise<string> {
    const data = await this.call<{ id: string }>('POST', '/customers/create', {
      email: input.email,
      ...(input.name ? { name: input.name } : {}),
      metadata: { userId: input.userId },
    });
    return data.id;
  }

  async createMonthlyProduct(input: {
    externalId: string;
    name: string;
    amountMinor: number;
  }): Promise<string> {
    const data = await this.call<{ id: string }>('POST', '/products/create', {
      externalId: input.externalId,
      name: input.name,
      price: input.amountMinor,
      currency: 'BRL',
      cycle: 'MONTHLY',
    });
    return data.id;
  }

  async createSubscriptionCheckout(
    input: SubscriptionCheckoutInput,
  ): Promise<{ checkoutId: string; url: string }> {
    const data = await this.call<{ id: string; url: string }>('POST', '/subscriptions/create', {
      items: [{ id: input.productId, quantity: 1 }],
      customerId: input.customerId,
      externalId: input.externalId,
      methods: ['CARD', 'PIX'],
      returnUrl: input.returnUrl,
      completionUrl: input.completionUrl,
      metadata: input.metadata,
    });
    return { checkoutId: data.id, url: data.url };
  }

  async cancelSubscription(providerSubscriptionId: string): Promise<void> {
    await this.call('POST', '/subscriptions/cancel', { id: providerSubscriptionId });
  }

  async getSubscription(providerSubscriptionId: string) {
    const data = asRecord(
      await this.call<unknown>(
        'GET',
        `/subscriptions/get?id=${encodeURIComponent(providerSubscriptionId)}`,
      ),
    );
    const status = (asText(data.status) ?? '').toUpperCase();
    const end = asText(data.currentPeriodEnd);
    return {
      status:
        status === 'ACTIVE'
          ? ('active' as const)
          : status === 'CANCELLED'
            ? ('cancelled' as const)
            : ('pending' as const),
      periodEnd: end ? new Date(end) : null,
    };
  }

  verifyWebhook(request: WebhookRequest): BillingEvent | null {
    const secret = request.headers['x-webhook-secret'];
    if (!secret || !equalText(secret, this.settings.webhookSecret)) return null;
    if (this.settings.webhookPublicKey) {
      const signature = request.headers['x-webhook-signature'];
      if (!signature || !this.validSignature(request.rawBody, signature)) return null;
    }
    let raw: Record<string, unknown>;
    try {
      raw = asRecord(JSON.parse(request.rawBody.toString('utf8')));
    } catch {
      return null;
    }
    const id = asText(raw.id);
    const event = asText(raw.event);
    if (!id || !event) return null;
    const data = asRecord(raw.data);
    const subscription = asRecord(data.subscription);
    const checkout = asRecord(data.checkout);
    const metadata = asRecord(data.metadata);
    const providerSubscriptionId =
      asText(subscription.id) ??
      asText(data.subscriptionId) ??
      (asText(data.id)?.startsWith('subs_') ? asText(data.id) : null);
    const end = asText(subscription.currentPeriodEnd) ?? asText(data.currentPeriodEnd);
    const kinds: Record<string, BillingEvent['kind']> = {
      'subscription.completed': 'activated',
      'subscription.renewed': 'renewed',
      'subscription.payment_failed': 'payment_failed',
      'subscription.cancelled': 'cancelled',
    };
    return {
      id,
      kind: kinds[event] ?? 'ignored',
      providerSubscriptionId,
      externalId:
        asText(data.externalId) ?? asText(checkout.externalId) ?? asText(metadata.checkoutId),
      providerCheckoutId: asText(checkout.id) ?? asText(data.checkoutId),
      periodEnd: end ? new Date(end) : null,
    };
  }

  /** HMAC-SHA256 em base64 do corpo cru, com a chave pública publicada pela AbacatePay como segredo. */
  private validSignature(rawBody: Buffer, signature: string): boolean {
    const key = this.settings.webhookPublicKey ?? '';
    const expected = createHmac('sha256', key).update(rawBody).digest('base64');
    return equalText(signature, expected);
  }
}
