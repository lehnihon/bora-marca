import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { businesses, businessMembers, products, services } from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

const SLUG = 'eletrica-exemplo-central';

let t: TestApp;
let database: Awaited<ReturnType<typeof createTestDatabase>>;
let customer: Agent;
let businessId: string;

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owner = await signUpVerified(t);
  ({ agent: customer } = await signUpVerified(t));
  await seedDirectory(t.db, owner.userId);
  const [business] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!business) throw new Error('seed business missing');
  businessId = business.id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: owner.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  // Perfil que só declara as categorias: nenhum serviço nem produto.
  await t.db.delete(services).where(eq(services.businessId, businessId));
  await t.db.delete(products).where(eq(products.businessId, businessId));
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('AC-08: perfil aprovado sem catálogo', () => {
  it('aparece na busca, pela categoria declarada, sem item fictício', async () => {
    const res = await customer.get('/api/v1/cities/socorro/businesses?q=eletrica');
    const found = (
      res.body as { data: { slug: string; services: unknown[]; products: unknown[] }[] }
    ).data.find((item) => item.slug === SLUG);
    expect(found).toMatchObject({ services: [], products: [] });
  });

  it('aceita pedido de orçamento pelas categorias declaradas', async () => {
    const res = await customer.get(`/api/v1/profiles/${SLUG}/request-options`);
    expect(res.status).toBe(200);
    const { data } = res.body as { data: { categories: unknown[]; services: unknown[] } };
    expect(data.categories.length).toBeGreaterThan(0);
    expect(data.services).toEqual([]);
  });

  it('não oferece horário nem produto para o carrinho', async () => {
    const booking = await customer.get(`/api/v1/profiles/${SLUG}/booking`);
    if (booking.status === 200) {
      expect((booking.body as { data: { services: unknown[] } }).data.services).toEqual([]);
    } else {
      expect([404, 409]).toContain(booking.status);
    }
    const shop = await customer.get(`/api/v1/profiles/${SLUG}/shop`);
    if (shop.status === 200) {
      expect((shop.body as { data: { products: unknown[] } }).data.products).toEqual([]);
    } else {
      expect([404, 409]).toContain(shop.status);
    }
    expect(await t.db.select().from(services).where(eq(services.businessId, businessId))).toEqual(
      [],
    );
  });
});
