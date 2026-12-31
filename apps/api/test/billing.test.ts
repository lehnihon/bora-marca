import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  adminRoleAssignments,
  billingCheckouts,
  businesses,
  businessMembers,
  planPrices,
  subscriptions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import {
  MEMORY_WEBHOOK_SECRET,
  type MemoryPaymentProvider,
} from '../src/modules/billing/memory-payment-provider.js';
import { PAYMENT_PROVIDER } from '../src/modules/billing/payment-provider.port.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let provider: MemoryPaymentProvider;
let admin: Agent;
let owner: Agent;
let customer: Agent;
let customerId: string;
let moderator: Agent;
const SLUG = 'hidraulica-exemplo-rural';

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const data = <T>(res: { body: unknown }) => (res.body as { data: T }).data;
const setPrice = (planCode: string, amountMinor: number, agent = admin) =>
  agent.put('/api/v1/admin/plan-prices').send({ planCode, amountMinor });
const checkout = (agent: Agent, planCode: string, businessSlug: string | null = null) =>
  agent.post('/api/v1/billing/checkout').send({ planCode, businessSlug });
const mine = async (agent: Agent) =>
  data<{
    customerPro: {
      subscriptionId: string;
      billed: boolean;
      cancelRequested: boolean;
      paymentFailed: boolean;
      endsAt: string;
    } | null;
    professional: { businessName: string; subscriptionId: string }[];
  }>(await agent.get('/api/v1/me/plan'));

async function webhook(
  body: Record<string, unknown>,
  secret: string | null = MEMORY_WEBHOOK_SECRET,
) {
  const req = request(t.app.getHttpServer())
    .post('/api/webhooks/abacatepay')
    .set('content-type', 'application/json');
  if (secret) req.set('x-webhook-secret', secret);
  return req.send(JSON.stringify(body));
}

/** Checkout aberto pelo cliente, com a externalId que o provedor devolveria nos eventos. */
async function pendingCheckoutId(userId: string): Promise<string> {
  const [row] = await t.db
    .select()
    .from(billingCheckouts)
    .where(eq(billingCheckouts.userId, userId));
  if (!row) throw new Error('checkout missing');
  return row.id;
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  provider = t.app.get<MemoryPaymentProvider>(PAYMENT_PROVIDER);
  const staff = await signUpVerified(t);
  admin = staff.agent;
  await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role: 'admin' });
  const mod = await signUpVerified(t);
  moderator = mod.agent;
  await t.db.insert(adminRoleAssignments).values({ userId: mod.userId, role: 'moderator' });
  const holder = await signUpVerified(t);
  owner = holder.agent;
  const buyer = await signUpVerified(t);
  customer = buyer.agent;
  customerId = buyer.userId;
  await seedDirectory(t.db, holder.userId);
  const [row] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!row) throw new Error('seed business missing');
  await t.db
    .insert(businessMembers)
    .values({ businessId: row.id, userId: holder.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

const activate = (checkoutId: string, subscriptionId: string, eventId = randomUUID(), extra = {}) =>
  webhook({
    id: eventId,
    kind: 'activated',
    externalId: checkoutId,
    providerSubscriptionId: subscriptionId,
    ...extra,
  });
const subscriptionRow = async (providerId: string) => {
  const [row] = await t.db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.providerSubscriptionId, providerId));
  return row;
};

describe('cobrança dos planos', () => {
  it('sem preço definido não abre checkout; só o admin define o preço', async () => {
    expect((await checkout(customer, 'customer_pro')).status).toBe(409);
    expect((await setPrice('customer_pro', 1990, moderator)).status).toBe(403);
    expect((await setPrice('customer_pro', 1990, customer)).status).toBe(403);
    expect((await setPrice('customer_pro', 50)).status).toBe(422);
    expect((await setPrice('customer_pro', 1990)).status).toBe(200);
    expect((await setPrice('professional_plus', 4990)).status).toBe(200);
    const offers = data<{ code: string; amountMinor: number | null }[]>(
      await customer.get('/api/v1/billing/plans'),
    );
    expect(offers).toEqual([
      expect.objectContaining({ code: 'customer_pro', amountMinor: 1990 }),
      expect.objectContaining({ code: 'professional_multi', amountMinor: null }),
      expect.objectContaining({ code: 'professional_plus', amountMinor: 4990 }),
    ]);
  });

  it('abre o checkout hospedado e repetir devolve o mesmo link', async () => {
    const first = await checkout(customer, 'customer_pro');
    expect(first.status).toBe(200);
    const again = await checkout(customer, 'customer_pro');
    expect(data<{ url: string }>(again).url).toBe(data<{ url: string }>(first).url);
    expect(provider.checkouts).toHaveLength(1);
    expect(provider.products.at(-1)?.amountMinor).toBe(1990);
  });

  it('plano profissional exige o negócio e que a conta o administre', async () => {
    expect((await checkout(customer, 'professional_plus')).status).toBe(422);
    expect((await checkout(customer, 'professional_plus', SLUG)).status).toBe(422);
    expect((await checkout(owner, 'customer_pro', SLUG)).status).toBe(422);
  });

  it('webhook sem segredo ou com segredo errado é recusado e nada muda', async () => {
    const checkoutId = await pendingCheckoutId(customerId);
    expect((await activate(checkoutId, 'subs_x')).status).toBe(200);
    await t.db.delete(subscriptions).where(eq(subscriptions.providerSubscriptionId, 'subs_x'));
    await t.db
      .update(billingCheckouts)
      .set({ status: 'pending' })
      .where(eq(billingCheckouts.id, checkoutId));
    const body = {
      id: randomUUID(),
      kind: 'activated',
      externalId: checkoutId,
      providerSubscriptionId: 'subs_bad',
    };
    expect((await webhook(body, null)).status).toBe(401);
    expect((await webhook(body, 'outro-segredo')).status).toBe(401);
    expect(await subscriptionRow('subs_bad')).toBeUndefined();
  });

  it('pagamento confirmado ativa o direito, e o mesmo evento repetido não duplica', async () => {
    const checkoutId = await pendingCheckoutId(customerId);
    const eventId = randomUUID();
    expect((await activate(checkoutId, 'subs_customer', eventId)).status).toBe(200);
    expect((await activate(checkoutId, 'subs_customer', eventId)).status).toBe(200);
    const rows = await t.db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, customerId));
    expect(rows.filter((row) => row.providerSubscriptionId === 'subs_customer')).toHaveLength(1);
    const plan = await mine(customer);
    expect(plan.customerPro).toMatchObject({
      billed: true,
      cancelRequested: false,
      paymentFailed: false,
    });
    expect((await checkout(customer, 'customer_pro')).status).toBe(409);
  });

  it('mudar o preço não altera quem já assina e vale para o próximo checkout', async () => {
    const before = await subscriptionRow('subs_customer');
    expect((await setPrice('customer_pro', 2990)).status).toBe(200);
    const after = await subscriptionRow('subs_customer');
    expect(after?.planPriceId).toBe(before?.planPriceId);
    const prices = await t.db.select().from(planPrices);
    expect(
      prices.filter((price) => price.status === 'active' && price.amountMinor === 2990),
    ).toHaveLength(1);
    expect(prices.some((price) => price.amountMinor === 1990 && price.status === 'archived')).toBe(
      true,
    );
    const listed = data<{ amountMinor: number }[]>(await admin.get('/api/v1/admin/plan-prices'));
    expect(listed.map((price) => price.amountMinor)).toContain(1990);
  });

  it('cobrança recusada mantém o direito até o fim do período e a renovação limpa o aviso', async () => {
    const failed = await webhook({
      id: randomUUID(),
      kind: 'payment_failed',
      providerSubscriptionId: 'subs_customer',
    });
    expect(failed.status).toBe(200);
    const during = await mine(customer);
    expect(during.customerPro).toMatchObject({ paymentFailed: true });
    const endsBefore = new Date(during.customerPro?.endsAt ?? '').getTime();
    await webhook({ id: randomUUID(), kind: 'renewed', providerSubscriptionId: 'subs_customer' });
    const renewed = await mine(customer);
    expect(renewed.customerPro?.paymentFailed).toBe(false);
    expect(new Date(renewed.customerPro?.endsAt ?? '').getTime()).toBeGreaterThan(endsBefore);
  });

  it('cancelar é só do titular, pede ao provedor, mantém o direito e não repete', async () => {
    const id = (await mine(customer)).customerPro?.subscriptionId ?? '';
    expect((await owner.post(`/api/v1/billing/subscriptions/${id}/cancel`)).status).toBe(404);
    expect((await customer.post(`/api/v1/billing/subscriptions/${id}/cancel`)).status).toBe(200);
    expect(provider.cancelled).toEqual(['subs_customer']);
    expect((await mine(customer)).customerPro).toMatchObject({ cancelRequested: true });
    expect((await customer.post(`/api/v1/billing/subscriptions/${id}/cancel`)).status).toBe(409);
  });

  it('plano profissional é por negócio e aparece no perfil do dono', async () => {
    expect((await checkout(owner, 'professional_plus', SLUG)).status).toBe(200);
    const [row] = await t.db
      .select()
      .from(billingCheckouts)
      .where(eq(billingCheckouts.status, 'pending'));
    expect(row?.businessId).not.toBeNull();
    expect(row?.planPriceId).toBeDefined();
    await activate(row?.id ?? '', 'subs_business');
    expect((await mine(owner)).professional).toEqual([
      expect.objectContaining({ businessName: expect.any(String) as string }),
    ]);
    expect((await checkout(owner, 'professional_plus', SLUG)).status).toBe(409);
  });

  it('assinatura vencida deixa de valer mesmo sem evento do provedor', async () => {
    await t.db
      .update(subscriptions)
      .set({
        currentPeriodEnd: new Date(Date.now() - 1000),
        currentPeriodStart: new Date(Date.now() - 86_400_000),
        startsAt: new Date(Date.now() - 86_400_000),
      })
      .where(eq(subscriptions.providerSubscriptionId, 'subs_customer'));
    expect((await mine(customer)).customerPro).toBeNull();
  });

  it('falha do provedor responde 503 sem deixar checkout pendente', async () => {
    const stranger = await signUpVerified(t);
    provider.failNext = true;
    expect((await checkout(stranger.agent, 'customer_pro')).status).toBe(503);
    const pending = await t.db
      .select()
      .from(billingCheckouts)
      .where(eq(billingCheckouts.userId, stranger.userId));
    expect(pending).toEqual([]);
    expect((await checkout(stranger.agent, 'customer_pro')).status).toBe(200);
  });
});
