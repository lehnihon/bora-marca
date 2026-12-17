import { createHmac } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { AbacatePayPaymentProvider } from './abacatepay-payment-provider.js';
import { ProviderError } from './payment-provider.port.js';

const SECRET = 's'.repeat(40);
const KEY = 'public-key-from-abacatepay';
const body = Buffer.from(
  JSON.stringify({
    id: 'log_1',
    event: 'subscription.completed',
    data: {
      externalId: 'chk-1',
      subscription: { id: 'subs_1', currentPeriodEnd: '2027-01-17T00:00:00Z' },
    },
  }),
);
const sign = (raw: Buffer) => createHmac('sha256', KEY).update(raw).digest('base64');

describe('adapter AbacatePay', () => {
  const provider = new AbacatePayPaymentProvider({
    apiKey: 'abc_dev_secret',
    webhookSecret: SECRET,
    webhookPublicKey: KEY,
  });

  it('recusa webhook sem segredo, com segredo errado ou assinatura inválida', () => {
    const headers = { 'x-webhook-secret': SECRET, 'x-webhook-signature': sign(body) };
    expect(provider.verifyWebhook({ rawBody: body, headers })).not.toBeNull();
    expect(provider.verifyWebhook({ rawBody: body, headers: {} })).toBeNull();
    expect(
      provider.verifyWebhook({ rawBody: body, headers: { ...headers, 'x-webhook-secret': 'x' } }),
    ).toBeNull();
    expect(
      provider.verifyWebhook({
        rawBody: body,
        headers: { ...headers, 'x-webhook-signature': 'AAAA' },
      }),
    ).toBeNull();
    expect(
      provider.verifyWebhook({
        rawBody: Buffer.from(`${body.toString()} `),
        headers,
      }),
    ).toBeNull();
  });

  it('traduz o evento e ignora os que não são de assinatura', () => {
    const headers = { 'x-webhook-secret': SECRET, 'x-webhook-signature': sign(body) };
    expect(provider.verifyWebhook({ rawBody: body, headers })).toMatchObject({
      id: 'log_1',
      kind: 'activated',
      externalId: 'chk-1',
      providerSubscriptionId: 'subs_1',
      periodEnd: new Date('2027-01-17T00:00:00Z'),
    });
    const other = Buffer.from(
      JSON.stringify({ id: 'log_2', event: 'checkout.completed', data: {} }),
    );
    expect(
      provider.verifyWebhook({
        rawBody: other,
        headers: { 'x-webhook-secret': SECRET, 'x-webhook-signature': sign(other) },
      }),
    ).toMatchObject({ kind: 'ignored' });
  });

  it('erro do provedor não vaza a chave nem o corpo', async () => {
    const fetcher = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ success: false, error: 'invalid abc_dev_secret' }), {
          status: 401,
        }),
      ),
    );
    const failing = new AbacatePayPaymentProvider(
      { apiKey: 'abc_dev_secret', webhookSecret: SECRET, webhookPublicKey: null },
      fetcher,
    );
    const error = await failing
      .ensureCustomer({ email: 'a@b.com', name: null, userId: 'u1' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ProviderError);
    expect((error as Error).message).not.toContain('abc_dev_secret');
    expect((error as Error).message).not.toContain('a@b.com');
  });
});
