import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  adminRoleAssignments,
  businesses,
  businessMembers,
  subscriptions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let admin: Agent;
let owner: Agent;
let ownerEmail: string;
let businessId: string;

const SLUG = 'hidraulica-exemplo-rural';

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const data = <T>(res: { body: unknown }) => (res.body as { data: T }).data;

const grant = (patch: Record<string, unknown> = {}) =>
  admin.post('/api/v1/admin/subscriptions').send({
    planCode: 'professional_plus',
    userEmail: ownerEmail,
    businessSlug: SLUG,
    days: 30,
    source: 'manual_grant',
    reason: 'Teste do plano.',
    ...patch,
  });
const product = (name: string, status = 'published') =>
  owner.post(`/api/v1/businesses/${businessId}/products`).send({
    name,
    description: null,
    categorySlug: 'materiais-eletricos',
    productKind: 'product',
    fulfillmentMode: 'pickup',
    priceType: 'fixed',
    priceMinMinor: 100,
    priceMaxMinor: null,
    priceNote: null,
    isAvailable: true,
    preparationMinutes: 0,
    minimumLeadTimeMinutes: 0,
    status,
  });
const order = async () =>
  data<{ slug: string }[]>(await owner.get('/api/v1/cities/socorro/businesses')).map(
    (item) => item.slug,
  );

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const session = await signUpVerified(t);
  owner = session.agent;
  ownerEmail = session.email;
  const staff = await signUpVerified(t);
  admin = staff.agent;
  await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role: 'admin' });
  await seedDirectory(t.db, session.userId);
  const [row] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!row) throw new Error('seed business missing');
  businessId = row.id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: session.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('planos sem cobrança', () => {
  it('não existem cupons, campanhas/resgates de benefícios nem early access de cliente no banco', async () => {
    const tables = await t.db.execute<{ table_name: string }>(
      sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
    );
    const names = tables.rows.map((row) => row.table_name);
    expect(names.filter((name) => /coupon|cupom|benefit|redemption|partner/i.test(name))).toEqual(
      [],
    );
    const features = await t.db.execute<{ feature_key: string; audience: string }>(
      sql`SELECT f.feature_key, p.audience FROM plan_features f JOIN plans p ON p.id = f.plan_id`,
    );
    const clientEarly = features.rows.filter(
      (row) => row.audience === 'customer' && /early|alert|priority_booking/i.test(row.feature_key),
    );
    expect(clientEarly).toEqual([]);
  });

  it('só o admin concede, uma vez por titular e só a quem administra o negócio', async () => {
    expect((await owner.get('/api/v1/admin/subscriptions')).status).toBe(403);
    expect((await grant({ userEmail: 'ninguem@bora-marca.test' })).status).toBe(422);
    expect((await grant({ businessSlug: 'nao-existe' })).status).toBe(422);
    expect((await grant({ businessSlug: null })).status).toBe(422);
    const results = await Promise.all([grant(), grant()]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(data<{ professional: unknown[] }>(await owner.get('/api/v1/me/plan'))).toMatchObject({
      customerPro: null,
      monthlyCreditQuota: 3,
    });
  });

  it('o plano vigente libera o limite de itens e sobe na busca; ao encerrar, nada é apagado', async () => {
    const [current] = data<{ id: string }[]>(await admin.get('/api/v1/admin/subscriptions'));
    for (let index = 0; index < 21; index += 1) {
      expect((await product(`Item ${String(index)}`)).status).toBe(201);
    }
    expect((await order())[0]).toBe(SLUG);

    const cancel = () =>
      admin
        .post(`/api/v1/admin/subscriptions/${current?.id ?? ''}/cancel`)
        .send({ reason: 'Fim do teste.' });
    expect((await cancel()).status).toBe(200);
    expect((await cancel()).status).toBe(409);
    expect((await product('Além do limite')).status).toBe(409);
    expect((await product('Rascunho além do limite', 'draft')).status).toBe(201);
  });

  it('visitante só vê a página de quem tem plano vigente, sem telefone nem coordenadas', async () => {
    const visitor = request(t.app.getHttpServer());
    const path = `/api/v1/profiles/${SLUG}`;
    expect((await visitor.get(`${path}/public`)).status).toBe(404);
    expect((await visitor.get(`${path}/details`)).status).toBe(401);
    expect((await owner.get(`${path}/details`)).status).toBe(200);

    const created = await grant();
    const page = await visitor.get(`${path}/public`);
    expect(page.status).toBe(200);
    expect(data<Record<string, unknown>>(page)).toMatchObject({
      slug: SLUG,
      professional: true,
      communityFeatured: false,
    });
    expect(JSON.stringify(page.body)).not.toMatch(/phone|latitude|longitude|addressLine/i);

    await admin
      .post(`/api/v1/admin/subscriptions/${data<{ id: string }>(created).id}/cancel`)
      .send({ reason: 'Fim do teste.' });
    expect((await visitor.get(`${path}/public`)).status).toBe(404);
  });

  it('vencido não vale, mesmo sem rotina de encerramento, e permite nova concessão', async () => {
    const created = await grant({ planCode: 'customer_pro', businessSlug: null });
    expect(created.status).toBe(201);
    const { id } = data<{ id: string }>(created);
    const past = new Date(Date.now() - 86_400_000);
    await t.db
      .update(subscriptions)
      .set({
        startsAt: new Date(past.getTime() - 86_400_000),
        currentPeriodStart: new Date(past.getTime() - 86_400_000),
        currentPeriodEnd: past,
      })
      .where(eq(subscriptions.id, id));
    expect(data<{ monthlyCreditQuota: number }>(await owner.get('/api/v1/me/plan'))).toMatchObject({
      customerPro: null,
      monthlyCreditQuota: 0,
    });
    expect((await grant({ planCode: 'customer_pro', businessSlug: null })).status).toBe(201);
  });
});
