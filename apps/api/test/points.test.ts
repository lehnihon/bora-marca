import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  availabilityRules,
  businesses,
  businessLocations,
  businessMedia,
  businessMembers,
  businessQuoteCategories,
  categories,
  entitlementGrants,
  levelAchievements,
  user,
  mediaAssets,
  pointTransactions,
  serviceRequests,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { plan, punctual } from '../src/modules/gamification/point-rules.js';
import { createTestDatabase } from './global-setup.js';
import {
  type Agent,
  fundCredits,
  signUpVerified,
  startTestApp,
  type TestApp,
  grantRoleDirect,
} from './helpers.js';

interface Summary {
  points: number;
  level: { code: string };
  entries: { rule: string; points: number }[];
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let provider: Agent;
let customer: Agent;
let customerId: string;
let slug: string;

const data = (res: { body: unknown }) => (res.body as { data: { id: string } }).data;
const points = async (agent: Agent) => {
  const res = await agent.get('/api/v1/me/points');
  expect(res.status).toBe(200);
  return (res.body as { data: Summary }).data;
};

/** Contratação concluída pela própria API, com o horário proposto para agora. */
async function completed(): Promise<string> {
  const created = await customer
    .post('/api/v1/service-requests')
    .set('idempotency-key', randomUUID())
    .send({
      businessSlug: slug,
      categorySlug: 'eletrica',
      itemId: null,
      description: 'Trocar o disjuntor do quadro.',
      urgency: 'standard',
      context: 'general',
      address: null,
      destination: null,
      preferredDate: null,
    });
  const { id } = data(created);
  const offered = await provider
    .post(`/api/v1/service-requests/${id}/quotes`)
    .set('idempotency-key', randomUUID())
    .send({
      amountMinor: 1000,
      description: 'Troca do disjuntor.',
      conditions: null,
      travelTerms: null,
      durationMinutes: null,
      proposedStartsAt: null,
      validUntil: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10),
    });
  const quoteId = (offered.body as { data: { quotes: { id: string }[] } }).data.quotes[0]?.id ?? '';
  await customer
    .post(`/api/v1/service-requests/${id}/quotes/${quoteId}/accept`)
    .send({ paymentMethod: 'pix' });
  for (const action of ['start', 'complete']) {
    await provider
      .post(`/api/v1/service-requests/${id}/transitions`)
      .send({ action, reason: null });
  }
  return id;
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owner = await signUpVerified(t);
  provider = owner.agent;
  const session = await signUpVerified(t);
  customer = session.agent;
  customerId = session.userId;
  await fundCredits(t, customerId);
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
  slug = business.slug;
  await t.db.delete(businessMembers).where(eq(businessMembers.businessId, business.id));
  await t.db
    .insert(businessMembers)
    .values({ businessId: business.id, userId: owner.userId, role: 'owner', status: 'active' });
  await t.db
    .insert(businessQuoteCategories)
    .values({ businessId: business.id, categoryId: category.id, isActive: true })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('pontos e níveis', () => {
  it('premia recorrência e avaliação uma única vez e estorna quando há contestação', async () => {
    await completed();
    expect((await points(customer)).points).toBe(0);
    const second = await completed();
    await customer
      .post('/api/v1/reviews')
      .send({ sourceType: 'service_request', sourceId: second, rating: 1, comment: null })
      .expect(201);

    const [first, again] = await Promise.all([points(customer), points(customer)]);
    expect(first.points).toBe(25);
    expect(again.points).toBe(25);
    expect(first.entries.map((entry) => entry.rule).sort()).toEqual([
      'recurrence_completed',
      'review_published',
    ]);

    await t.db
      .update(serviceRequests)
      .set({ disputeOpenedAt: new Date() })
      .where(eq(serviceRequests.id, second));
    const after = await points(customer);
    expect(after.points).toBe(0);
    expect(after.entries.filter((entry) => entry.rule === 'reversal')).toHaveLength(2);
    expect((await points(customer)).entries).toHaveLength(4);
  });

  it('o dono pontua por perfil completo, sem repetir ao editar', async () => {
    const [business] = await t.db.select().from(businesses).where(eq(businesses.slug, slug));
    if (!business) throw new Error('business missing');
    const [owner] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, business.id));
    const earned = async () =>
      (await points(provider)).entries.filter((entry) => entry.rule === 'profile_completed');
    await t.db
      .update(businesses)
      .set({ description: 'Elétrica residencial.', phoneE164: '+5519990000000' })
      .where(eq(businesses.id, business.id));
    await t.db.insert(availabilityRules).values({
      businessId: business.id,
      weekday: 1,
      startLocalTime: '08:00',
      endLocalTime: '18:00',
      timezone: 'America/Sao_Paulo',
    });
    await t.db
      .insert(businessLocations)
      .values({ businessId: business.id, name: 'Sede' })
      .onConflictDoNothing();
    await provider
      .post(`/api/v1/businesses/${business.id}/items`)
      .send({
        name: 'Item do perfil',
        description: null,
        categorySlug: 'materiais-eletricos',
        action: 'order',
        fulfillmentMode: null,
        durationMinutes: null,
        priceType: 'fixed',
        priceMinMinor: 100,
        priceMaxMinor: null,
        priceNote: null,
        status: 'published',
      })
      .expect(201);
    // Sem logo o perfil ainda não está completo.
    expect(await earned()).toHaveLength(0);

    const [logo] = await t.db
      .insert(mediaAssets)
      .values({
        ownerUserId: owner?.userId ?? '',
        businessId: business.id,
        purpose: 'business_logo',
        mediaKind: 'image',
        storageProvider: 'local',
        storageKey: 'private/test/logo',
        mimeType: 'image/webp',
        byteSize: 10,
        width: 192,
        height: 192,
        checksumSha256: 'a'.repeat(64),
        status: 'ready',
        uploadExpiresAt: new Date(),
        uploadedAt: new Date(),
        processedAt: new Date(),
      })
      .returning();
    await t.db
      .insert(businessMedia)
      .values({ businessId: business.id, mediaId: logo?.id ?? '', role: 'logo', isPrimary: true });
    expect(await earned()).toHaveLength(1);

    await t.db.update(businesses).set({ description: null }).where(eq(businesses.id, business.id));
    expect(await earned()).toHaveLength(1);
  });

  it('cada nível com bônus é conquistado uma vez e não se perde na queda', async () => {
    const [entry] = await t.db
      .insert(pointTransactions)
      .values({
        userId: customerId,
        points: 120,
        transactionType: 'adjustment',
        eventType: 'admin_adjustment',
        sourceEventKey: 'test:adjustment',
        occurredAt: new Date(),
      })
      .returning();
    expect((await points(customer)).level.code).toBe('level_2');
    await points(customer);
    await t.db.insert(pointTransactions).values({
      userId: customerId,
      points: -120,
      transactionType: 'reversal',
      eventType: 'admin_adjustment',
      sourceEventKey: 'reversal:test:adjustment',
      occurredAt: new Date(),
      reversesTransactionId: entry?.id ?? null,
    });
    expect((await points(customer)).level.code).toBe('level_1');
    const reached = await t.db
      .select()
      .from(levelAchievements)
      .where(eq(levelAchievements.userId, customerId));
    expect(reached).toHaveLength(1);
  });

  it('o limite mensal vale para prêmios novos e o horário tem janela nos dois lados', () => {
    const at = new Date('2026-03-10T12:00:00Z');
    const facts = Array.from({ length: 7 }, (_, index) => ({
      rule: 'review_published' as const,
      key: `review:${String(index)}`,
      at,
    }));
    expect(plan(facts, []).awards).toHaveLength(5);
    expect(punctual(at, new Date('2026-03-10T12:10:00Z'))).toBe(true);
    expect(punctual(at, new Date('2026-03-10T12:11:00Z'))).toBe(false);
    expect(punctual(at, new Date('2026-03-10T10:00:00Z'))).toBe(false);
  });

  it('o nível 3 libera 2 fotos extras por 7 dias, uma vez, só para quem administra o negócio', async () => {
    const [business] = await t.db.select().from(businesses).where(eq(businesses.slug, slug));
    if (!business) throw new Error('business missing');
    const [member] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, business.id));
    await t.db.insert(pointTransactions).values({
      userId: member?.userId ?? '',
      points: 400,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:level-3',
      occurredAt: new Date(),
    });
    // Leituras simultâneas não duplicam a conquista nem a liberação.
    const reads = await Promise.all([points(provider), points(provider), points(provider)]);
    expect(reads.map((item) => item.level.code)).toEqual(['level_3', 'level_3', 'level_3']);
    const list = async () =>
      (
        (await provider.get('/api/v1/me/points/unlocks')).body as {
          data: { id: string; status: string; photoBonusEndsAt: string | null }[];
        }
      ).data;
    const [unlock] = await list();
    expect(await list()).toHaveLength(1);
    expect(unlock?.status).toBe('available');

    const activate = (agent: Agent) =>
      agent
        .post(`/api/v1/me/points/unlocks/${unlock?.id ?? ''}/activate`)
        .send({ businessId: business.id });
    // Quem não é dono da liberação não a encontra; quem não administra o negócio não ativa.
    expect((await activate(customer)).status).toBe(404);
    const both = await Promise.all([activate(provider), activate(provider)]);
    expect(both.map((res) => res.status).sort()).toEqual([200, 409]);
    const [after] = await list();
    expect(after?.status).toBe('activated');
    const days = (new Date(after?.photoBonusEndsAt ?? '').getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);
    const [grant] = await t.db
      .select()
      .from(entitlementGrants)
      .where(eq(entitlementGrants.businessId, business.id));
    expect(grant).toMatchObject({ featureKey: 'profile_photo_bonus', amount: 2 });
  });

  it('o Ouro aparece só na listagem; o Diamante, também no perfil, com o 5º crédito', async () => {
    const [business] = await t.db.select().from(businesses).where(eq(businesses.slug, slug));
    const [member] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, business?.id ?? ''));
    const shown = async () => {
      const list = await customer.get('/api/v1/cities/socorro/businesses');
      const profile = await customer.get(`/api/v1/profiles/${slug}/details`);
      const row = (list.body as { data: { slug: string; medal: string | null }[] }).data.find(
        (item) => item.slug === slug,
      );
      return {
        medal: row?.medal,
        diamond: (profile.body as { data: { diamond: boolean } }).data.diamond,
      };
    };
    expect(await shown()).toEqual({ medal: 'gold', diamond: false });

    await t.db.insert(pointTransactions).values({
      userId: member?.userId ?? '',
      points: 1500,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:level-5',
      occurredAt: new Date(),
    });
    expect((await points(provider)).level.code).toBe('level_5');
    expect(await shown()).toEqual({ medal: 'diamond', diamond: true });
    const reached = await t.db
      .select()
      .from(levelAchievements)
      .where(eq(levelAchievements.userId, member?.userId ?? ''));
    expect(reached).toHaveLength(4);
    const credits = await provider.get('/api/v1/me/credits');
    expect((credits.body as { data: { balance: number } }).data.balance).toBe(5);
  });

  it('a equipe estorna um lançamento uma vez, sem apagar o extrato; conta comum não acessa', async () => {
    const admin = await signUpVerified(t);
    await grantRoleDirect(t, admin.userId, 'admin');
    const [holder] = await t.db.select().from(user).where(eq(user.id, customerId));
    const lookup = { userEmail: holder?.email };
    expect((await provider.post('/api/v1/admin/point-lookups').send(lookup)).status).toBe(403);
    await t.db.insert(pointTransactions).values({
      userId: customerId,
      points: 40,
      transactionType: 'adjustment',
      eventType: 'admin_adjustment',
      sourceEventKey: 'test:to-reverse',
      occurredAt: new Date(),
    });
    const ledger = (res: { body: unknown }) =>
      (
        res.body as {
          data: { points: number; entries: { id: string; points: number; reversible: boolean }[] };
        }
      ).data;
    const found = ledger(await admin.agent.post('/api/v1/admin/point-lookups').send(lookup));
    const target = found.entries.find((item) => item.points === 40 && item.reversible);
    if (!target) throw new Error('entry missing');
    const reverse = () =>
      admin.agent
        .post('/api/v1/admin/point-reversals')
        .send({ transactionId: target.id, reason: 'Lançamento indevido.' });
    const done = await reverse();
    expect(done.status).toBe(200);
    expect(ledger(done).points).toBe(found.points - 40);
    expect(ledger(done).entries).toHaveLength(found.entries.length + 1);
    expect((await reverse()).status).toBe(409);
  });
});
