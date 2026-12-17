/** Porta do provedor de cobrança dos planos (ADR 0018). Nenhum dado de cartão passa por aqui. */
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

/** Falha de comunicação ou recusa do provedor; nunca carrega a chave nem o corpo da requisição. */
export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProviderError';
  }
}

export interface SubscriptionCheckoutInput {
  /** Id do nosso `billing_checkouts`; volta nos eventos. */
  readonly externalId: string;
  readonly customerId: string;
  readonly productId: string;
  readonly returnUrl: string;
  readonly completionUrl: string;
  readonly metadata: Readonly<Record<string, string>>;
}

/** Evento normalizado; o adapter traduz o formato do provedor. */
export interface BillingEvent {
  /** Estável entre reenvios; base da deduplicação. */
  readonly id: string;
  readonly kind: 'activated' | 'renewed' | 'payment_failed' | 'cancelled' | 'ignored';
  readonly providerSubscriptionId: string | null;
  /** `externalId` do checkout que originou a assinatura. */
  readonly externalId: string | null;
  readonly providerCheckoutId: string | null;
  /** Fim do período pago, quando o evento informa. */
  readonly periodEnd: Date | null;
}

export interface WebhookRequest {
  readonly rawBody: Buffer;
  readonly headers: Readonly<Record<string, string | undefined>>;
}

export interface PaymentProviderPort {
  ensureCustomer(input: { email: string; name: string | null; userId: string }): Promise<string>;
  /** Produto mensal com o preço informado; um novo a cada preço novo. */
  createMonthlyProduct(input: {
    externalId: string;
    name: string;
    amountMinor: number;
  }): Promise<string>;
  createSubscriptionCheckout(
    input: SubscriptionCheckoutInput,
  ): Promise<{ checkoutId: string; url: string }>;
  cancelSubscription(providerSubscriptionId: string): Promise<void>;
  /** Estado atual no provedor, para reconciliar webhook perdido. */
  getSubscription(providerSubscriptionId: string): Promise<{
    status: 'active' | 'cancelled' | 'pending';
    periodEnd: Date | null;
  }>;
  /** Confere segredo e assinatura sobre o corpo cru. `null` quando inválido. */
  verifyWebhook(request: WebhookRequest): BillingEvent | null;
}
