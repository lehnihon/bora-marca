import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  categories,
  orders,
  outboxEvents,
  productOptionGroups,
  productOptions,
  products,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import {
  DeliveryError,
  type MemoryPushSender,
  PUSH_SENDER,
} from '../src/modules/notifications/channels.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { OrderExpirySweep } from '../src/modules/orders/order-expiry.sweep.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Order {
  id: string;
  status: string;
  totalMinor: number;
  customerPhone: string | null;
  actions: string[];
  items: { lineTotalMinor: number; options: string[] }[];
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let provider: Agent;
let customer: Agent;
let slug: string;
let productId: string;
let optionId: string;

const data = (res: { body: unknown }) => (res.body as { data: Order }).data;
const at = (days: number) =>
  `${new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)}T12:00`;

const body = (patch: Record<string, unknown> = {}) => ({
  businessSlug: slug,
  items: [{ productId, quantity: 2, optionIds: [optionId] }],
  requestedAt: at(3),
  paymentMethod: 'pix',
  notes: null,
  expectedTotalMinor: 9000,
  ...patch,
});
const create = (
  patch: Record<string, unknown> = {},
  key: string = randomUUID(),
  agent = customer,
) => agent.post('/api/v1/orders').set('idempotency-key', key).send(body(patch));
const act = (agent: Agent, id: string, action: string, reason: string | null = null) =>
  agent.post(`/api/v1/orders/${id}/transitions`).send({ action, reason });

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owner = await signUpVerified(t);
  provider = owner.agent;
  customer = (await signUpVerified(t)).agent;
  await seedDirectory(t.db, owner.userId);
  const [business] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  const [category] = await t.db
    .insert(categories)
    .values({ name: 'Materiais', slug: 'materiais-teste', kind: 'product' })
    .returning();
  if (!business || !category) throw new Error('seed missing');
  slug = business.slug;
  await t.db
    .insert(businessMembers)
    .values({ businessId: business.id, userId: owner.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  const [product] = await t.db
    .insert(products)
    .values({
      businessId: business.id,
      categoryId: category.id,
      name: 'Kit de tomadas',
      slug: 'kit-de-tomadas',
      productKind: 'preorder',
      fulfillmentMode: 'pickup',
      priceType: 'fixed',
      priceMinMinor: 4000,
      minimumLeadTimeMinutes: 60 * 24,
      dailyCapacity: 3,
      status: 'published',
    })
    .returning();
  if (!product) throw new Error('product missing');
  productId = product.id;
  const [group] = await t.db
    .insert(productOptionGroups)
    .values({
      productId,
      name: 'Cor',
      minSelections: 1,
      maxSelections: 1,
      isRequired: true,
      sortOrder: 0,
    })
    .returning();
  const [option] = await t.db
    .insert(productOptions)
    .values({ groupId: group?.id ?? '', name: 'Branca', additionalPriceMinor: 500, sortOrder: 0 })
    .returning();
  optionId = option?.id ?? '';
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('pedido de produtos', () => {
  it('mostra o catálogo e recalcula o total no servidor', async () => {
    const response = await customer.get(`/api/v1/profiles/${slug}/shop`);
    const shop = (response.body as { data: { canOrder: boolean; products: unknown[] } }).data;
    expect(shop.canOrder).toBe(true);
    expect(shop.products).toHaveLength(1);

    expect((await create({ expectedTotalMinor: 100 })).status).toBe(409);
    expect((await create({ requestedAt: at(0) })).status).toBe(422);
    expect((await create({ items: [{ productId, quantity: 1, optionIds: [] }] })).status).toBe(422);
    expect((await create({}, randomUUID(), provider)).status).toBe(409);
  });

  it('a capacidade do dia vale mesmo com pedidos simultâneos, e a chave não duplica', async () => {
    const results = await Promise.all([
      create({ requestedAt: at(10) }),
      create({ requestedAt: at(10) }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);

    const key = randomUUID();
    const first = data(await create({ requestedAt: at(11) }, key));
    expect(data(await create({ requestedAt: at(11) }, key)).id).toBe(first.id);
    expect(first.items[0]).toMatchObject({ lineTotalMinor: 9000, options: ['Branca'] });
  });

  it('segue da confirmação à retirada e guarda o que foi combinado', async () => {
    const { id } = data(await create({ requestedAt: at(5) }));
    await t.db.update(products).set({ priceMinMinor: 9999 }).where(eq(products.id, productId));
    const stranger = (await signUpVerified(t)).agent;
    expect((await stranger.get(`/api/v1/orders/${id}`)).status).toBe(404);
    expect((await act(customer, id, 'confirm')).status).toBe(409);
    for (const action of ['confirm', 'prepare', 'ready']) {
      expect((await act(provider, id, action)).status).toBe(200);
    }
    expect((await act(customer, id, 'cancel', 'Desisti.')).status).toBe(409);
    const done = data(await act(provider, id, 'complete'));
    expect(done).toMatchObject({ status: 'completed', totalMinor: 9000 });
    await t.db.update(products).set({ priceMinMinor: 4000 }).where(eq(products.id, productId));
  });

  it('recusa pede motivo; sem resposta o pedido expira', async () => {
    const first = data(await create({ requestedAt: at(6) }));
    expect((await act(provider, first.id, 'reject')).status).toBe(422);
    expect(data(await act(provider, first.id, 'reject', 'Sem material.')).status).toBe('rejected');

    const second = data(await create({ requestedAt: at(7) }));
    await t.app.get(OrderExpirySweep).run(new Date(Date.now() + 2 * 86_400_000));
    const after = data(await customer.get(`/api/v1/orders/${second.id}`));
    expect(after).toMatchObject({ status: 'expired', actions: [] });
  });

  it('o pagamento é só declarado: fica registrado sem mudar o andamento, e estranho não declara', async () => {
    const { id } = data(await create({ requestedAt: at(15) }));
    await act(provider, id, 'confirm').expect(200);
    const report = (agent: Agent) => agent.post(`/api/v1/orders/${id}/payment-report`);
    expect((await report((await signUpVerified(t)).agent)).status).toBe(404);
    const done = await report(customer);
    expect(done.status).toBe(200);
    expect((done.body as { data: { paymentStatus: string; status: string } }).data).toMatchObject({
      paymentStatus: 'reported_paid',
      status: 'confirmed',
    });
  });
});

describe('antecedência, corte e prazo de resposta', () => {
  async function extraProduct(patch: Record<string, unknown>, name: string) {
    const [source] = await t.db.select().from(products).where(eq(products.id, productId));
    if (!source) throw new Error('product missing');
    const [created] = await t.db
      .insert(products)
      .values({
        businessId: source.businessId,
        categoryId: source.categoryId,
        name,
        slug: `${name.toLowerCase().replace(/\W+/g, '-')}-${randomUUID().slice(0, 6)}`,
        productKind: 'product',
        fulfillmentMode: 'pickup',
        priceType: 'fixed',
        priceMinMinor: 1000,
        status: 'published',
        ...patch,
      })
      .returning();
    if (!created) throw new Error('product missing');
    return created.id;
  }
  const order = (id: string, patch: Record<string, unknown> = {}) =>
    create({
      items: [{ productId: id, quantity: 1, optionIds: [] }],
      expectedTotalMinor: 1000,
      ...patch,
    });
  const errorOf = (res: { body: unknown }) => (res.body as { error: { code: string } }).error.code;

  it('recusa data que não respeita a antecedência do item, e aceita a que respeita', async () => {
    const id = await extraProduct(
      { productKind: 'preorder', minimumLeadTimeMinutes: 5 * 24 * 60 },
      'Bolo grande',
    );
    const early = await order(id, { requestedAt: at(2) });
    expect(early.status).toBe(422);
    expect(errorOf(early)).toBe('validation_failed');
    expect((await order(id, { requestedAt: at(8) })).status).toBe(201);
  });

  it('vale o maior entre antecedência e preparo, de todos os itens do pedido', async () => {
    const quick = await extraProduct({ minimumLeadTimeMinutes: 0 }, 'Doce rápido');
    const slow = await extraProduct({ preparationMinutes: 4 * 24 * 60 }, 'Doce lento');
    const both = (when: string) =>
      create({
        items: [
          { productId: quick, quantity: 1, optionIds: [] },
          { productId: slow, quantity: 1, optionIds: [] },
        ],
        expectedTotalMinor: 2000,
        requestedAt: when,
      });
    expect((await both(at(2))).status).toBe(422);
    expect((await both(at(9))).status).toBe(201);
  });

  it('horário de corte fecha o próprio dia, mas não os dias seguintes', async () => {
    const closed = await extraProduct({ orderCutoffLocalTime: '00:00' }, 'Pão do dia');
    const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
      new Date(),
    );
    const sameDay = await order(closed, { requestedAt: `${local}T23:59` });
    expect(sameDay.status).toBe(422);
    expect((await order(closed, { requestedAt: at(9) })).status).toBe(201);
  });

  it('depois do prazo de resposta ninguém confirma nem recusa, mesmo antes da varredura', async () => {
    const id = await extraProduct({}, 'Encomenda expirando');
    const placed = data(await order(id, { requestedAt: at(12) }));
    expect(placed.actions).toEqual(expect.arrayContaining(['cancel']));
    await t.db
      .update(orders)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(orders.id, placed.id));

    const view = data(await provider.get(`/api/v1/orders/${placed.id}`));
    expect(view.actions).not.toContain('confirm');
    expect(view.actions).not.toContain('reject');
    expect((await act(provider, placed.id, 'confirm')).status).toBe(409);
    expect((await act(provider, placed.id, 'reject', 'Sem estoque.')).status).toBe(409);

    await t.app.get(OrderExpirySweep).run(new Date());
    expect(data(await customer.get(`/api/v1/orders/${placed.id}`)).status).toBe('expired');
  });

  it('confirmação e varredura ao mesmo tempo terminam em um só estado', async () => {
    const id = await extraProduct({}, 'Encomenda concorrente');
    const placed = data(await order(id, { requestedAt: at(13) }));
    await t.db
      .update(orders)
      .set({ expiresAt: new Date(Date.now() + 1500) })
      .where(eq(orders.id, placed.id));
    await new Promise((resolve) => setTimeout(resolve, 1600));
    const [confirmed] = await Promise.all([
      act(provider, placed.id, 'confirm'),
      t.app.get(OrderExpirySweep).run(new Date()),
    ]);
    // A varredura pula linha travada pela confirmação; a rodada periódica seguinte a alcança.
    await t.app.get(OrderExpirySweep).run(new Date());
    const final = data(await customer.get(`/api/v1/orders/${placed.id}`));
    expect(final.status).toBe('expired');
    expect(confirmed.status).toBe(409);
  });
});

describe('avisos e itens sem preço calculável', () => {
  it('falha de envio não impede atualizar o pedido, e repetir não publica o evento de novo', async () => {
    const sender = t.app.get<MemoryPushSender>(PUSH_SENDER);
    sender.failures.push(
      ...Array.from({ length: 30 }, () => new DeliveryError('unavailable', true)),
    );
    const key = randomUUID();
    const events = async () => (await t.db.select().from(outboxEvents)).length;
    const { id } = data(await create({ requestedAt: at(20) }, key));
    const created = await events();
    expect(data(await create({ requestedAt: at(20) }, key)).id).toBe(id);
    expect(await events()).toBe(created);

    expect((await act(provider, id, 'confirm')).status).toBe(200);
    const confirmed = await events();
    expect((await act(provider, id, 'confirm')).status).toBe(409);
    expect(await events()).toBe(confirmed);

    await t.app.get(NotificationPipeline).drain();
    expect(data(await customer.get(`/api/v1/orders/${id}`)).status).toBe('confirmed');
    expect(data(await act(provider, id, 'prepare')).status).toBe('preparing');
    sender.failures.length = 0;
  });

  it('item sem preço fixo não vira pedido nem publica evento', async () => {
    await t.db
      .update(products)
      .set({ priceType: 'on_request', priceMinMinor: null })
      .where(eq(products.id, productId));
    const before = {
      orders: (await t.db.select().from(orders)).length,
      events: (await t.db.select().from(outboxEvents)).length,
    };
    const refused = await create({ requestedAt: at(25) });
    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect(refused.status).toBeLessThan(500);
    expect({
      orders: (await t.db.select().from(orders)).length,
      events: (await t.db.select().from(outboxEvents)).length,
    }).toEqual(before);
    await t.db
      .update(products)
      .set({ priceType: 'fixed', priceMinMinor: 4000 })
      .where(eq(products.id, productId));
  });
});
