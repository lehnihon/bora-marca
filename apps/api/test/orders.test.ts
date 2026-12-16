import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  categories,
  productOptionGroups,
  productOptions,
  products,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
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
});
