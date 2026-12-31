import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessQuoteCategories,
  categories,
  creditConsumptions,
  plans,
  pointTransactions,
  serviceRequests,
  subscriptions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { CreditService } from '../src/modules/credits/credit.service.js';
import { createTestDatabase } from './global-setup.js';
import {
  type Agent,
  grantRoleDirect,
  signUpVerified,
  startTestApp,
  type TestApp,
} from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let admin: Agent;
let businessId: string;

const balance = async (agent: Agent) => {
  const res = await agent.get('/api/v1/me/credits');
  expect(res.status).toBe(200);
  return (res.body as { data: { balance: number; nextRechargeAt: string | null } }).data;
};

const ask = (agent: Agent, key: string = randomUUID()) =>
  agent.post('/api/v1/service-requests').set('idempotency-key', key).send({
    businessSlug: 'eletrica-exemplo-central',
    categorySlug: 'eletrica',
    itemId: null,
    description: 'Trocar o disjuntor do quadro.',
    urgency: 'standard',
    context: 'general',
    address: null,
    destination: null,
    preferredDate: null,
  });

const adjust = (agent: Agent, body: object, key: string = randomUUID()) =>
  agent.post('/api/v1/admin/credit-adjustments').set('idempotency-key', key).send(body);

async function subscribe(userId: string, code: string, business: string | null) {
  const [plan] = await t.db.select().from(plans).where(eq(plans.code, code));
  if (!plan) throw new Error('plan missing');
  const now = new Date();
  await t.db.insert(subscriptions).values({
    userId,
    planId: plan.id,
    audience: plan.audience,
    businessId: business,
    status: 'comped',
    source: 'manual_grant',
    startsAt: now,
    currentPeriodStart: now,
    currentPeriodEnd: new Date(now.getTime() + 30 * 86_400_000),
  });
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const staff = await signUpVerified(t);
  admin = staff.agent;
  await grantRoleDirect(t, staff.userId, 'admin');
  await seedDirectory(t.db, (await signUpVerified(t)).userId);
  const [business] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  const [category] = await t.db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, 'eletrica'), eq(categories.kind, 'item')));
  if (!business || !category) throw new Error('seed missing');
  businessId = business.id;
  await t.db
    .insert(businessQuoteCategories)
    .values({ businessId, categoryId: category.id, isActive: true })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('créditos de ação', () => {
  it('um crédito inicial, consumido uma vez por pedido, sem devolução', async () => {
    const { agent } = await signUpVerified(t);
    // Inicial mais a entrada do mês (ADR 0029).
    const first = await balance(agent);
    expect(first.balance).toBe(2);
    expect(first.nextRechargeAt).toMatch(/-01T00:00:00\.000Z$/);
    expect((await balance(agent)).balance).toBe(2);
    await ask(agent).expect(201);

    const key = randomUUID();
    const created = await ask(agent, key);
    expect(created.status).toBe(201);
    const { id } = (created.body as { data: { id: string } }).data;
    expect((await ask(agent, key)).status).toBe(201);
    expect((await balance(agent)).balance).toBe(0);
    await agent
      .post(`/api/v1/service-requests/${id}/transitions`)
      .send({ action: 'cancel', reason: 'Não preciso mais.' })
      .expect(200);
    expect((await balance(agent)).balance).toBe(0);

    const blocked = await ask(agent);
    expect(blocked.status).toBe(409);
    expect((blocked.body as { error: { code: string } }).error.code).toBe('insufficient_credits');
  });

  it('com saldo 1, dois pedidos simultâneos criam um só', async () => {
    const { agent, userId } = await signUpVerified(t);
    await ask(agent).expect(201);
    const results = await Promise.all([ask(agent), ask(agent)]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    const rows = await t.db
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.customerUserId, userId));
    expect(rows).toHaveLength(2);
  });

  it('nível dá um crédito permanente, uma vez', async () => {
    const { agent, userId } = await signUpVerified(t);
    await t.db.insert(pointTransactions).values({
      userId,
      points: 100,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:levels',
      occurredAt: new Date(),
    });
    // Inicial, nível 2 e a entrada do mês.
    expect((await balance(agent)).balance).toBe(3);
    await t.db.insert(pointTransactions).values({
      userId,
      points: -100,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:levels-down',
      occurredAt: new Date(),
    });
    expect((await balance(agent)).balance).toBe(3);
  });

  it('a partir do Ouro o cliente ganha mais 1 por mês; o profissional não tem entrada gratuita', async () => {
    const gold = await signUpVerified(t);
    await t.db.insert(pointTransactions).values({
      userId: gold.userId,
      points: 320,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:gold',
      occurredAt: new Date(),
    });
    // Inicial, níveis 2 e 3, entrada do mês e a do Ouro.
    expect((await balance(gold.agent)).balance).toBe(5);

    const professional = await signUpVerified(t, { accountType: 'professional' });
    expect(await balance(professional.agent)).toEqual({
      balance: 1,
      limit: 5,
      nextRechargeAt: null,
    });
  });

  it('a recarga é de 3 por mês, sem somar planos e sem passar de 5', async () => {
    const both = await signUpVerified(t);
    await subscribe(both.userId, 'customer_pro', null);
    await subscribe(both.userId, 'professional_plus', businessId);
    const first = await balance(both.agent);
    expect(first.balance).toBe(5);
    expect(first.nextRechargeAt).toMatch(/-01T00:00:00\.000Z$/);
    await ask(both.agent).expect(201);
    expect((await balance(both.agent)).balance).toBe(4);

    // Quem não abre o app é recarregado pela tarefa periódica, uma só vez.
    const absent = await signUpVerified(t);
    await subscribe(absent.userId, 'customer_pro', null);
    const credits = t.app.get(CreditService);
    await credits.recharge(new Date());
    await credits.recharge(new Date());
    expect((await balance(absent.agent)).balance).toBe(5);
  });

  it('o ajuste é só do admin, idempotente, limitado a 5 e não apaga consumos', async () => {
    const holder = await signUpVerified(t);
    const grant = {
      operation: 'grant',
      userEmail: holder.email,
      quantity: 5,
      reason: 'Erro nosso.',
    };
    expect((await adjust(holder.agent, grant)).status).toBe(403);
    await ask(holder.agent).expect(201);
    const key = randomUUID();
    await adjust(admin, grant, key).expect(200);
    await adjust(admin, grant, key).expect(200);
    expect((await balance(holder.agent)).balance).toBe(5);
    expect((await adjust(admin, grant)).status).toBe(409);
    await adjust(admin, {
      operation: 'revoke',
      userEmail: holder.email,
      reason: 'Fraude comprovada.',
    }).expect(200);
    expect((await balance(holder.agent)).balance).toBe(0);
    const used = await t.db
      .select()
      .from(creditConsumptions)
      .where(eq(creditConsumptions.userId, holder.userId));
    expect(used).toHaveLength(1);
  });

  it('o excedente do teto é descartado', async () => {
    const { agent, userId } = await signUpVerified(t);
    await t.db.insert(pointTransactions).values({
      userId,
      points: 700,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:top',
      occurredAt: new Date(),
    });
    await subscribe(userId, 'customer_pro', null);
    expect((await balance(agent)).balance).toBe(5);
  });
});
