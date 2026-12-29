import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  availabilityRules,
  businesses,
  businessMembers,
  categories,
  items,
  orders,
  outboxEvents,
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
  whatsappUrl: string | null;
  actions: string[];
  items: { lineTotalMinor: number; name: string }[];
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let provider: Agent;
let customer: Agent;
let slug: string;
let itemId: string;

const data = (res: { body: unknown }) => (res.body as { data: Order }).data;
const at = (days: number) =>
  `${new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)}T12:00`;

const body = (patch: Record<string, unknown> = {}) => ({
  businessSlug: slug,
  items: [{ itemId, quantity: 2 }],
  requestedAt: at(3),
  paymentMethod: 'pix',
  notes: null,
  expectedTotalMinor: 8000,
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
    .values({ name: 'Materiais', slug: 'materiais-teste', kind: 'item' })
    .returning();
  if (!business || !category) throw new Error('seed missing');
  slug = business.slug;
  await t.db
    .insert(businessMembers)
    .values({ businessId: business.id, userId: owner.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  const [item] = await t.db
    .insert(items)
    .values({
      businessId: business.id,
      categoryId: category.id,
      name: 'Kit de tomadas',
      slug: 'kit-de-tomadas',
      action: 'order',
      priceType: 'fixed',
      priceMinMinor: 4000,
      status: 'published',
    })
    .returning();
  if (!item) throw new Error('item missing');
  itemId = item.id;
  await t.db.insert(availabilityRules).values(
    [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      businessId: business.id,
      weekday,
      startLocalTime: '08:00',
      endLocalTime: '18:00',
      timezone: 'America/Sao_Paulo',
    })),
  );
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('pedido de itens', () => {
  it('mostra o catálogo e recalcula o total no servidor', async () => {
    const response = await customer.get(`/api/v1/profiles/${slug}/booking`);
    const options = (response.body as { data: { items: unknown[] } }).data;
    expect(options.items).toMatchObject([{ id: itemId, action: 'order', durationMinutes: 0 }]);

    expect((await create({ expectedTotalMinor: 100 })).status).toBe(409);
    expect((await create({ requestedAt: at(-1) })).status).toBe(422);
    // Fora do expediente.
    expect((await create({ requestedAt: at(3).replace('T12:00', 'T22:00') })).status).toBe(422);
    const unknown = [{ itemId: randomUUID(), quantity: 1 }];
    expect((await create({ items: unknown })).status).toBe(422);
    expect((await create({}, randomUUID(), provider)).status).toBe(409);
  });

  it('a chave não duplica o pedido, mesmo com envios simultâneos', async () => {
    const key = randomUUID();
    const [first, second] = await Promise.all([
      create({ requestedAt: at(11) }, key),
      create({ requestedAt: at(11) }, key),
    ]);
    expect(data(first).id).toBe(data(second).id);
    expect(data(first).items[0]).toMatchObject({ lineTotalMinor: 8000, name: 'Kit de tomadas' });
  });

  it('segue da confirmação à retirada e guarda o que foi combinado', async () => {
    const { id } = data(await create({ requestedAt: at(5) }));
    await t.db.update(items).set({ priceMinMinor: 9999 }).where(eq(items.id, itemId));
    const stranger = (await signUpVerified(t)).agent;
    expect((await stranger.get(`/api/v1/orders/${id}`)).status).toBe(404);
    expect((await act(customer, id, 'confirm')).status).toBe(409);
    for (const action of ['confirm', 'prepare', 'ready']) {
      expect((await act(provider, id, action)).status).toBe(200);
    }
    expect((await act(customer, id, 'cancel', 'Desisti.')).status).toBe(409);
    const done = data(await act(provider, id, 'complete'));
    expect(done).toMatchObject({ status: 'completed', totalMinor: 8000 });
    await t.db.update(items).set({ priceMinMinor: 4000 }).where(eq(items.id, itemId));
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

  it('cada lado ganha a conversa no WhatsApp quando o telefone é visível', async () => {
    const [item] = await t.db.select().from(items).where(eq(items.id, itemId));
    if (!item) throw new Error('item missing');
    await t.db
      .update(businesses)
      .set({ phoneE164: '+5519900000177' })
      .where(eq(businesses.id, item.businessId));
    const mine = data(await create({ requestedAt: at(16) }));
    expect(mine.whatsappUrl).toContain('https://wa.me/5519900000177?text=');
    const before = data(await provider.get(`/api/v1/orders/${mine.id}`));
    expect(before.whatsappUrl).toBeNull();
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

describe('data pedida e prazo de resposta', () => {
  async function extraItem(name: string) {
    const [source] = await t.db.select().from(items).where(eq(items.id, itemId));
    if (!source) throw new Error('item missing');
    const [created] = await t.db
      .insert(items)
      .values({
        businessId: source.businessId,
        categoryId: source.categoryId,
        name,
        slug: `${name.toLowerCase().replace(/\W+/g, '-')}-${randomUUID().slice(0, 6)}`,
        action: 'order',
        priceType: 'fixed',
        priceMinMinor: 1000,
        status: 'published',
      })
      .returning();
    if (!created) throw new Error('item missing');
    return created.id;
  }
  const order = (id: string, patch: Record<string, unknown> = {}) =>
    create({ items: [{ itemId: id, quantity: 1 }], expectedTotalMinor: 1000, ...patch });

  it('recusa data que já passou e aceita uma futura', async () => {
    const id = await extraItem('Bolo grande');
    expect((await order(id, { requestedAt: at(-1) })).status).toBe(422);
    expect((await order(id, { requestedAt: at(2) })).status).toBe(201);
  });

  it('depois do prazo de resposta ninguém confirma nem recusa, mesmo antes da varredura', async () => {
    const id = await extraItem('Encomenda expirando');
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
    const id = await extraItem('Encomenda concorrente');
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
      .update(items)
      .set({ priceType: 'on_request', priceMinMinor: null })
      .where(eq(items.id, itemId));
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
      .update(items)
      .set({ priceType: 'fixed', priceMinMinor: 4000 })
      .where(eq(items.id, itemId));
  });
});
