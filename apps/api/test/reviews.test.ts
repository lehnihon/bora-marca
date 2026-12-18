import { randomUUID } from 'node:crypto';

import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  adminRoleAssignments,
  reviews,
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
let support: Agent;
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
  agent.post('/api/v1/reviews').send({ sourceType: 'service_request', sourceId, rating });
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
  const agent = await signUpVerified(t);
  support = agent.agent;
  await t.db.insert(adminRoleAssignments).values({ userId: agent.userId, role: 'support_agent' });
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
    const edited = await customer.put(`/api/v1/reviews/${mine.review.id}`).send({ rating: 4 });
    expect(edited.status).toBe(200);
    const second = await completed();
    await review(second, 5);
    expect(await profile()).toMatchObject({ average: 4.5, count: 2 });
  });

  it('envios simultâneos para a mesma origem deixam uma só avaliação', async () => {
    const id = await completed();
    const same = await Promise.all([review(id, 5), review(id, 5)]);
    expect(same.map((res) => res.status)).toEqual([201, 201]);
    const other = await completed();
    const rivals = await Promise.all([review(other, 5), review(other, 1)]);
    expect(rivals.map((res) => res.status).sort()).toEqual([201, 409]);
    const rows = await t.db
      .select()
      .from(reviews)
      .where(inArray(reviews.serviceRequestId, [id, other]));
    expect(rows).toHaveLength(2);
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

describe('contestação da conclusão', () => {
  const dispute = (id: string) =>
    customer
      .post(`/api/v1/service-requests/${id}/dispute`)
      .send({ reason: 'O serviço ficou incompleto.' });
  const queue = async () =>
    data<{ sourceType: string; sourceId: string; openedBy: string }[]>(
      await support.get('/api/v1/admin/disputes'),
    );
  const decide = (id: string, decision: 'dismiss' | 'invalidate', agent = support) =>
    agent
      .post(`/api/v1/admin/disputes/service_request/${id}/resolution`)
      .send({ decision, reason: 'Conferido com as duas partes.' });

  it('suporte rejeita a contestação e a avaliação volta à média; decidir de novo é 409', async () => {
    const before = (await profile()).count;
    const id = await completed();
    await review(id, 5);
    expect((await profile()).count).toBe(before + 1);
    expect((await dispute(id)).status).toBe(200);
    expect((await profile()).count).toBe(before);

    // Contestações abertas por testes anteriores também aparecem na fila.
    expect((await queue()).filter((item) => item.sourceId === id)).toEqual([
      expect.objectContaining({
        sourceType: 'service_request',
        sourceId: id,
        openedBy: 'customer',
      }),
    ]);
    expect((await decide(id, 'dismiss', customer)).status).toBe(403);
    expect((await decide(id, 'dismiss', moderator)).status).toBe(403);
    expect((await decide(id, 'dismiss')).status).toBe(200);
    expect((await decide(id, 'dismiss')).status).toBe(409);
    expect((await profile()).count).toBe(before + 1);
    expect((await queue()).some((item) => item.sourceId === id)).toBe(false);
  });

  it('suporte reverte a conclusão: continua fora da média e não abre nova contestação', async () => {
    const before = (await profile()).count;
    const id = await completed();
    await review(id, 4);
    await dispute(id);
    expect((await decide(id, 'invalidate')).status).toBe(200);
    expect((await profile()).count).toBe(before);
    expect((await queue()).some((item) => item.sourceId === id)).toBe(false);
    expect((await decide(id, 'invalidate')).status).toBe(409);
    expect((await decide(id, 'dismiss')).status).toBe(409);
    const [row] = await t.db.select().from(serviceRequests).where(eq(serviceRequests.id, id));
    expect(row?.completionReversedAt).toBeInstanceOf(Date);
    expect(row?.disputeResolution).toBe('execution_invalidated');
  });

  it('exige motivo e rejeita origem inexistente', async () => {
    const id = await completed();
    await dispute(id);
    const short = await support
      .post(`/api/v1/admin/disputes/service_request/${id}/resolution`)
      .send({ decision: 'dismiss', reason: 'ok' });
    expect(short.status).toBe(422);
    const missing = await support
      .post(`/api/v1/admin/disputes/service_request/${randomUUID()}/resolution`)
      .send({ decision: 'dismiss', reason: 'Conferido com as duas partes.' });
    expect(missing.status).toBe(404);
  });
});
