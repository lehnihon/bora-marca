import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  adminRoleAssignments,
  businesses,
  businessMembers,
  businessQuoteCategories,
  categories,
  serviceRequests,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, fundCredits, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let provider: Agent;
let customer: Agent;
let moderator: Agent;
let slug: string;

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const data = <T>(res: { body: unknown }) => (res.body as { data: T }).data;

/** Contratação concluída pela própria API: pedido, proposta, aceite, início e conclusão. */
async function completed(): Promise<string> {
  const created = await customer
    .post('/api/v1/service-requests')
    .set('idempotency-key', randomUUID())
    .send({
      businessSlug: slug,
      categorySlug: 'eletrica',
      serviceId: null,
      description: 'Trocar o disjuntor do quadro.',
      urgency: 'standard',
      context: 'general',
      address: null,
      destination: null,
      preferredDate: null,
    });
  const { id } = data<{ id: string }>(created);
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
  const quoteId = data<{ quotes: { id: string }[] }>(offered).quotes[0]?.id ?? '';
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
const review = (sourceId: string, rating: number, agent = customer) =>
  agent
    .post('/api/v1/reviews')
    .send({ sourceType: 'service_request', sourceId, rating, comment: 'Bom atendimento.' });
const profile = async () =>
  data<{ average: number | null; count: number; items: { id: string; authorName: string }[] }>(
    await customer.get(`/api/v1/profiles/${slug}/reviews`),
  );

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owner = await signUpVerified(t);
  provider = owner.agent;
  const session = await signUpVerified(t);
  customer = session.agent;
  await fundCredits(t, session.userId);
  const staff = await signUpVerified(t);
  moderator = staff.agent;
  await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role: 'moderator' });
  await seedDirectory(t.db, owner.userId);
  const [business] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  const [category] = await t.db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, 'eletrica'), eq(categories.kind, 'service')));
  if (!business || !category) throw new Error('seed missing');
  slug = business.slug;
  await t.db
    .insert(businessMembers)
    .values({ businessId: business.id, userId: owner.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  await t.db
    .insert(businessQuoteCategories)
    .values({ businessId: business.id, categoryId: category.id, isActive: true })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('avaliações', () => {
  it('só o cliente de contratação concluída avalia, uma vez, e pode editar', async () => {
    const id = await completed();
    const stranger = (await signUpVerified(t)).agent;
    expect((await review(id, 5, stranger)).status).toBe(404);
    expect((await review(id, 5, provider)).status).toBe(404);
    expect((await review(id, 6)).status).toBe(422);
    expect((await review(id, 5)).status).toBe(201);
    expect((await review(id, 5)).status).toBe(201);
    expect((await review(id, 1)).status).toBe(409);

    const mine = data<{ review: { id: string } }>(
      await customer.get(`/api/v1/me/reviews/service_request/${id}`),
    );
    const edited = await customer
      .put(`/api/v1/reviews/${mine.review.id}`)
      .send({ rating: 4, comment: null });
    expect(edited.status).toBe(200);
    const second = await completed();
    await review(second, 5);
    expect(await profile()).toMatchObject({ average: 4.5, count: 2 });
  });

  it('contestação tira a avaliação da média', async () => {
    const before = (await profile()).count;
    const id = await completed();
    await review(id, 1);
    await t.db
      .update(serviceRequests)
      .set({ disputeOpenedAt: new Date() })
      .where(eq(serviceRequests.id, id));
    expect((await profile()).count).toBe(before);
  });

  it('denúncia passa pela moderação, que oculta com motivo sem alterar a nota', async () => {
    const before = await profile();
    const target = before.items[0]?.id ?? '';
    const send = () =>
      provider.post(`/api/v1/reviews/${target}/reports`).send({ reason: 'fake', details: null });
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(409);
    expect((await customer.get('/api/v1/admin/review-reports')).status).toBe(403);
    const [report] = data<{ id: string }[]>(await moderator.get('/api/v1/admin/review-reports'));
    const decide = () =>
      moderator
        .post(`/api/v1/admin/review-reports/${report?.id ?? ''}/decision`)
        .send({ decision: 'approve', reason: 'Não corresponde ao atendimento.' });
    expect((await decide()).status).toBe(200);
    expect((await decide()).status).toBe(409);
    expect((await profile()).count).toBe(before.count - 1);
  });
});
