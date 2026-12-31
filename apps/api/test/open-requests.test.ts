import { randomUUID } from 'node:crypto';

import { and, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businessMembers,
  businessQuoteCategories,
  businesses,
  categories,
  invitationStatusHistory,
  neighborhoods,
  notifications,
  plans,
  quotes,
  serviceRequestInvitations,
  serviceRequests,
  subscriptions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { FollowUpSweep } from '../src/modules/follow-ups/follow-up.sweep.js';
import { RequestExpirySweep } from '../src/modules/quotes/request-expiry.sweep.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { OpenRequestFanOutSweep } from '../src/modules/quotes/open-request-fanout.sweep.js';
import { createTestDatabase } from './global-setup.js';
import { creditGrants } from '../src/database/schema/index.js';
import { type Agent, fundCredits, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Request {
  id: string;
  status: string;
  businessName: string | null;
  customerName: string;
  customerPhone: string | null;
  address: string | null;
  district: string | null;
  quotes: { id: string; businessName: string }[];
  actions: string[];
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let customer: Agent;
let first: { agent: Agent; base: string; businessId: string };
let second: { agent: Agent; base: string; businessId: string };
let district: string;
let customerId: string;

const data = (res: { body: unknown }) => (res.body as { data: Request }).data;
const list = (res: { body: unknown }) => (res.body as { data: Request[] }).data;
const post = (patch: Record<string, unknown> = {}, key: string = randomUUID()) =>
  customer
    .post('/api/v1/open-service-requests')
    .set('idempotency-key', key)
    .send({
      citySlug: 'socorro',
      categorySlug: 'eletrica',
      neighborhoodSlug: district,
      description: 'Trocar o disjuntor do quadro.',
      urgency: 'standard',
      context: 'home_service',
      addressLine: 'Rua Reservada, 42',
      preferredDate: null,
      ...patch,
    });
/** Roda o worker que convida, como faria a fila. */
const fanOut = async () => {
  await t.app.get(NotificationPipeline).drain();
  await t.app.get(OpenRequestFanOutSweep).run(new Date());
  t.app.get(NotificationPipeline).kick();
  await t.app.get(NotificationPipeline).drain();
};
const ask = async (patch: Record<string, unknown> = {}, key: string = randomUUID()) => {
  const res = await post(patch, key);
  await fanOut();
  return res;
};
const offer = (provider: typeof first, requestId: string, amountMinor: number) =>
  provider.agent
    .post(`${provider.base}/${requestId}/quotes`)
    .set('idempotency-key', randomUUID())
    .send({
      amountMinor,
      description: 'Troca do disjuntor.',
      conditions: null,
      travelTerms: null,
      durationMinutes: null,
      proposedStartsAt: null,
      validUntil: new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10),
    });

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owners = [await signUpVerified(t), await signUpVerified(t)] as const;
  const session = await signUpVerified(t, { name: 'Maria Teste Silva' });
  customer = session.agent;
  customerId = session.userId;
  await fundCredits(t, session.userId);
  await seedDirectory(t.db, (await signUpVerified(t)).userId);
  const [category] = await t.db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, 'eletrica'), eq(categories.kind, 'item')));
  const [seeded] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  if (!category || !seeded) throw new Error('seed missing');
  const [other] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'hidraulica-exemplo-rural'));
  if (!other) throw new Error('seed missing');
  const [area] = await t.db
    .select()
    .from(neighborhoods)
    .where(eq(neighborhoods.cityId, seeded.cityId));
  district =
    area?.slug ??
    (
      await t.db
        .insert(neighborhoods)
        .values({
          cityId: seeded.cityId,
          name: 'Centro',
          slug: 'centro',
          source: 'seed',
          centroidLatitude: -22.59,
          centroidLongitude: -46.53,
        })
        .returning()
    )[0]?.slug ??
    '';
  const providers = [];
  for (const [index, business] of [seeded, other].entries()) {
    const owner = owners[index];
    if (!owner) throw new Error('owner missing');
    await t.db
      .insert(businessMembers)
      .values({ businessId: business.id, userId: owner.userId, role: 'owner', status: 'active' })
      .onConflictDoNothing();
    await t.db
      .insert(businessQuoteCategories)
      .values({ businessId: business.id, categoryId: category.id, isActive: true })
      .onConflictDoNothing();
    providers.push({
      agent: owner.agent,
      base: `/api/v1/businesses/${business.id}/opportunities`,
      businessId: business.id,
    });
  }
  [first, second] = providers as [typeof first, typeof second];
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('pedido aberto por categoria', () => {
  it('convida os elegíveis uma vez e não entrega dados pessoais antes do aceite', async () => {
    expect((await ask({ description: 'Me chame no (19) 99999-8888 hoje.' })).status).toBe(422);
    const key = randomUUID();
    const created = await ask({}, key);
    expect(created.status).toBe(201);
    const { id } = data(created);
    expect(data(await ask({}, key)).id).toBe(id);
    const invitations = await t.db
      .select()
      .from(serviceRequestInvitations)
      .where(eq(serviceRequestInvitations.serviceRequestId, id));
    expect(invitations.length).toBeGreaterThanOrEqual(2);
    expect(new Set(invitations.map((item) => item.businessId)).size).toBe(invitations.length);

    const seen = data(await first.agent.get(`${first.base}/${id}`));
    expect(seen).toMatchObject({ customerName: 'M. T.', customerPhone: null, address: null });
    expect(seen.district).not.toBeNull();
    expect((await first.agent.get(`/api/v1/service-requests/${id}`)).status).toBe(404);
    // Um convidado não usa a caixa de outro negócio.
    expect((await first.agent.get(`${second.base}/${id}`)).status).toBe(404);
  });

  it('o convite sai no worker, e retomar um fan-out interrompido só convida quem falta', async () => {
    const created = await post();
    expect(created.status).toBe(201);
    const { id } = data(created);
    const invited = () =>
      t.db
        .select()
        .from(serviceRequestInvitations)
        .where(eq(serviceRequestInvitations.serviceRequestId, id));
    expect(await invited()).toHaveLength(0);
    await fanOut();
    const all = await invited();
    expect(all.length).toBeGreaterThanOrEqual(2);
    await fanOut();
    expect(await invited()).toHaveLength(all.length);

    // Como se o worker tivesse caído antes do último lote.
    const missing = all[0];
    if (!missing) throw new Error('invitation missing');
    await t.db
      .delete(invitationStatusHistory)
      .where(eq(invitationStatusHistory.invitationId, missing.id));
    await t.db
      .delete(serviceRequestInvitations)
      .where(eq(serviceRequestInvitations.id, missing.id));
    await t.db.update(serviceRequests).set({ fannedOutAt: null }).where(eq(serviceRequests.id, id));
    await Promise.all([fanOut(), fanOut()]);
    const again = await invited();
    expect(again.map((item) => item.businessId).sort()).toEqual(
      all.map((item) => item.businessId).sort(),
    );
  });

  it('cada negócio propõe sem ver o outro e só um orçamento é aceito', async () => {
    const { id } = data(await ask());
    expect((await offer(first, id, 1000)).status).toBe(201);
    const beforeSecond = data(await second.agent.get(`${second.base}/${id}`));
    expect(beforeSecond).toMatchObject({ status: 'viewed', quotes: [] });
    expect((await offer(second, id, 2000)).status).toBe(201);

    const mine = data(await customer.get(`/api/v1/service-requests/${id}`));
    expect(mine.businessName).toBeNull();
    expect(mine.quotes).toHaveLength(2);
    const accept = (quoteId: string) =>
      customer
        .post(`/api/v1/service-requests/${id}/quotes/${quoteId}/accept`)
        .send({ paymentMethod: 'pix' });
    const results = await Promise.all(mine.quotes.map((quote) => accept(quote.id)));
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);

    const winner = results.find((res) => res.status === 200);
    if (!winner) throw new Error('no winner');
    const hired = data(winner).businessName;
    const firstName = mine.quotes.find((quote) => quote.businessName === hired);
    expect(firstName).toBeDefined();
    const views = await Promise.all(
      [first, second].map((provider) => provider.agent.get(`/api/v1/service-requests/${id}`)),
    );
    expect(views.map((res) => res.status).sort()).toEqual([200, 404]);
    const chosen = views.find((res) => res.status === 200);
    if (!chosen) throw new Error('no chosen view');
    expect(data(chosen)).toMatchObject({
      address: 'Rua Reservada, 42',
      customerName: 'Maria Teste Silva',
    });
    // Quem orçou e não ganhou é avisado, uma vez.
    await expect
      .poll(async () => {
        await t.app.get(NotificationPipeline).run();
        const titles = await Promise.all(
          [first, second].map(async (provider) => {
            const res = await provider.agent.get('/api/v1/me/notifications?limit=100');
            return (res.body as { data: { title: string }[] }).data.filter(
              (item) => item.title === 'Outra proposta foi escolhida',
            ).length;
          }),
        );
        return titles.sort();
      })
      .toEqual([0, 1]);

    // Com data combinada, o lembrete de 1 hora sai para os dois lados, uma vez.
    const startsAt = new Date(Date.now() + 30 * 3_600_000);
    await t.db
      .update(quotes)
      .set({ proposedStartsAt: startsAt })
      .where(and(eq(quotes.serviceRequestId, id), eq(quotes.status, 'accepted')));
    const near = new Date(startsAt.getTime() - 30 * 60_000);
    await t.app.get(FollowUpSweep).run(near);
    await t.app.get(FollowUpSweep).run(near);
    const reminders = await t.db
      .select({ title: notifications.title, userId: notifications.userId })
      .from(notifications)
      .where(sql`${notifications.data}->>'subject' = ${`quote:${id}`}`);
    // Um por pessoa (o negócio pode ter mais de um responsável), sem repetir na segunda passada.
    expect(new Set(reminders.map((item) => item.userId)).size).toBe(reminders.length);
    expect([...new Set(reminders.map((item) => item.title))].sort()).toEqual([
      'Serviço em 1 hora',
      'Seu serviço em 1 hora',
    ]);

    // Quem não foi escolhido perde a oportunidade; o escolhido segue com acesso.
    const after = await Promise.all(
      [first, second].map((provider) => provider.agent.get(`${provider.base}/${id}`)),
    );
    expect(after.map((res) => res.status).sort()).toEqual([200, 404]);
  });

  it('com um plano profissional elegível, os demais só recebem 6 horas depois', async () => {
    const [plan] = await t.db.select().from(plans).where(eq(plans.code, 'professional_plus'));
    if (!plan) throw new Error('plan missing');
    const [owner] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, first.businessId));
    const now = new Date();
    const [subscription] = await t.db
      .insert(subscriptions)
      .values({
        userId: owner?.userId ?? '',
        planId: plan.id,
        audience: 'professional',
        businessId: first.businessId,
        status: 'comped',
        source: 'manual_grant',
        startsAt: now,
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 86_400_000),
      })
      .returning();

    const { id } = data(await ask());
    const later = data(await ask()).id;
    expect((await first.agent.get(`${first.base}/${id}`)).status).toBe(200);
    expect((await second.agent.get(`${second.base}/${id}`)).status).toBe(404);

    // O cliente vê o estado da liberação, sem saber quais negócios aguardam; os negócios não veem esse campo.
    const waiting = data(await customer.get(`/api/v1/service-requests/${id}`)) as unknown as {
      inviteWave: { state: string; standardReleaseAt: string | null } | null;
    };
    expect(waiting.inviteWave?.state).toBe('priority_first');
    const releaseAt = new Date(waiting.inviteWave?.standardReleaseAt ?? '').getTime();
    expect(Math.abs(releaseAt - (Date.now() + 6 * 3_600_000))).toBeLessThan(5 * 60_000);
    const asProvider = data(await first.agent.get(`${first.base}/${id}`)) as unknown as {
      inviteWave: unknown;
    };
    expect(asProvider.inviteWave).toBeNull();

    // Pedido cancelado antes da hora não chega a ninguém.
    await customer
      .post(`/api/v1/service-requests/${later}/transitions`)
      .send({ action: 'cancel', reason: 'Desisti.' });
    const sweep = t.app.get(RequestExpirySweep);
    await sweep.run(new Date(Date.now() + 5 * 3_600_000));
    expect((await second.agent.get(`${second.base}/${id}`)).status).toBe(404);
    await sweep.run(new Date(Date.now() + 6 * 3_600_000 + 1000));
    await sweep.run(new Date(Date.now() + 6 * 3_600_000 + 2000));
    expect((await second.agent.get(`${second.base}/${id}`)).status).toBe(200);
    expect((await second.agent.get(`${second.base}/${later}`)).status).toBe(404);
    const released = data(await customer.get(`/api/v1/service-requests/${id}`)) as unknown as {
      inviteWave: { state: string; standardReleaseAt: string | null } | null;
    };
    expect(released.inviteWave).toEqual({ state: 'all_invited', standardReleaseAt: null });

    await t.db
      .update(subscriptions)
      .set({ status: 'cancelled' })
      .where(eq(subscriptions.id, subscription?.id ?? ''));
  });

  it('quem recusa sai, o opt-out não é convidado e o pedido vence em 48 horas', async () => {
    const { id } = data(await ask());
    expect((await first.agent.post(`${first.base}/${id}/decline`)).status).toBe(200);
    expect((await offer(first, id, 100)).status).toBe(404);

    await second.agent
      .post(`/api/v1/businesses/${second.businessId}/lead-preferences`)
      .send({ categorySlug: 'eletrica', enabled: false })
      .expect(200);
    const preferences = `/api/v1/businesses/${second.businessId}/lead-preferences`;
    expect((await second.agent.get(preferences).expect(200)).body).toMatchObject({
      data: expect.arrayContaining([
        { categorySlug: 'eletrica', categoryName: 'Elétrica', enabled: false },
      ]) as unknown,
    });
    await first.agent.get(preferences).expect(404);
    const after = data(await ask()).id;
    expect((await second.agent.get(`${second.base}/${after}`)).status).toBe(404);
    expect(list(await second.agent.get(second.base)).map((item) => item.id)).toContain(id);

    await t.app.get(RequestExpirySweep).run(new Date(Date.now() + 49 * 3_600_000));
    expect(data(await customer.get(`/api/v1/service-requests/${id}`)).status).toBe('expired');
    expect(list(await second.agent.get(second.base))).toEqual([]);
  });

  it('aceite antes da onda e plano vencido: ninguém recebe tarde, e plano vencido não dá prioridade', async () => {
    const [plan] = await t.db.select().from(plans).where(eq(plans.code, 'professional_plus'));
    if (!plan) throw new Error('plan missing');
    const [owner] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, first.businessId));
    const now = new Date();
    await t.db.insert(subscriptions).values({
      userId: owner?.userId ?? '',
      planId: plan.id,
      audience: 'professional',
      businessId: first.businessId,
      status: 'comped',
      source: 'manual_grant',
      startsAt: now,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(now.getTime() + 86_400_000),
    });

    // O caso anterior deixou a categoria desligada para o segundo negócio.
    await second.agent
      .post(`/api/v1/businesses/${second.businessId}/lead-preferences`)
      .send({ categorySlug: 'eletrica', enabled: true })
      .expect(200);
    // Saldo único com teto 5: os casos anteriores gastaram créditos, então repõe com um ajuste novo.
    await t.db.insert(creditGrants).values({
      userId: customerId,
      source: 'admin_adjustment',
      quantity: 5,
      grantedByUserId: customerId,
      reason: 'Saldo de teste.',
      sourceEventKey: 'test:refill',
    });
    const { id } = data(await ask());
    expect((await offer(first, id, 1500)).status).toBe(201);
    const [quote] = data(await customer.get(`/api/v1/service-requests/${id}`)).quotes;
    await customer
      .post(`/api/v1/service-requests/${id}/quotes/${quote?.id ?? ''}/accept`)
      .send({ paymentMethod: 'pix' })
      .expect(200);
    const sweep = t.app.get(RequestExpirySweep);
    await sweep.run(new Date(Date.now() + 6 * 3_600_000 + 1000));
    await sweep.run(new Date(Date.now() + 6 * 3_600_000 + 2000));
    expect((await second.agent.get(`${second.base}/${id}`)).status).toBe(404);

    // Plano que já venceu na criação do pedido não dá prioridade: todos recebem na hora.
    await t.db
      .update(subscriptions)
      .set({
        status: 'expired',
        startsAt: new Date(now.getTime() - 3 * 86_400_000),
        currentPeriodStart: new Date(now.getTime() - 3 * 86_400_000),
        currentPeriodEnd: new Date(now.getTime() - 86_400_000),
      })
      .where(eq(subscriptions.businessId, first.businessId));
    const created = await ask();
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const immediate = data(created).id;
    expect((await second.agent.get(`${second.base}/${immediate}`)).status).toBe(200);
    expect((await first.agent.get(`${first.base}/${immediate}`)).status).toBe(200);
  });
});
