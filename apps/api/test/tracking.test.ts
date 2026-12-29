import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  adminRoleAssignments,
  auditLogs,
  businessQuoteCategories,
  outboxEvents,
  categories,
  trackingAccessGrants,
  trackingPoints,
  trackingSessions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { TrackingExpirySweep } from '../src/modules/tracking/tracking-expiry.sweep.js';
import { at, createShop, createShopRefs, dateIn, type ShopRefs } from './booking-fixtures.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, fundCredits, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Request {
  id: string;
  status: string;
  address: string | null;
  district: string | null;
  customerPhone: string | null;
  acceptedQuoteId: string | null;
  actions: string[];
  quotes: { id: string; version: number; status: string }[];
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let provider: Agent;
let customer: Agent;
let businessId: string;
let slug: string;
let categorySlug: string;
let stranger: Agent;
let support: Agent;
let moderator: Agent;

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const data = (res: { body: unknown }) => (res.body as { data: Request }).data;

const body = (patch: Record<string, unknown> = {}) => ({
  businessSlug: slug,
  categorySlug,
  itemId: null,
  description: 'Preciso trocar a fiação da cozinha.',
  urgency: 'standard',
  context: 'home_service',
  address: { line: 'Rua das Flores, 10', district: 'Centro' },
  destination: null,
  preferredDate: day(5),
  ...patch,
});
const create = (
  patch: Record<string, unknown> = {},
  key: string = randomUUID(),
  agent = customer,
) => agent.post('/api/v1/service-requests').set('idempotency-key', key).send(body(patch));
const offer = (id: string, patch: Record<string, unknown> = {}, key: string = randomUUID()) =>
  provider
    .post(`/api/v1/service-requests/${id}/quotes`)
    .set('idempotency-key', key)
    .send({
      amountMinor: 25_000,
      description: 'Troca da fiação e das tomadas.',
      conditions: null,
      travelTerms: null,
      durationMinutes: 120,
      proposedStartsAt: null,
      validUntil: day(7),
      ...patch,
    });
const accept = (id: string, quoteId: string, agent = customer) =>
  agent
    .post(`/api/v1/service-requests/${id}/quotes/${quoteId}/accept`)
    .send({ paymentMethod: 'pix' });
const act = (agent: Agent, id: string, action: string, reason: string | null = null) =>
  agent.post(`/api/v1/service-requests/${id}/transitions`).send({ action, reason });

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owner = await signUpVerified(t);
  provider = owner.agent;
  const session = await signUpVerified(t);
  customer = session.agent;
  await fundCredits(t, session.userId);
  stranger = (await signUpVerified(t)).agent;
  for (const role of ['support_agent', 'moderator'] as const) {
    const staff = await signUpVerified(t);
    await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role });
    if (role === 'support_agent') support = staff.agent;
    else moderator = staff.agent;
  }
  await seedDirectory(t.db, owner.userId);
  const [business] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  if (!business) throw new Error('seed business missing');
  businessId = business.id;
  slug = business.slug;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: owner.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  const [category] = await t.db.select().from(categories).where(eq(categories.slug, 'eletrica'));
  if (!category) throw new Error('seed category missing');
  categorySlug = category.slug;
  await t.db
    .insert(businessQuoteCategories)
    .values({ businessId, categoryId: category.id, isActive: true })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

interface Session {
  id: string;
  status: string;
  canShare: boolean;
  lastPointAt: string | null;
  stale: boolean;
  position: { latitude: number } | null;
}

const HOUR = 3_600_000;
const session = (res: { body: unknown }) => (res.body as { data: Session }).data;
const tracking = (agent: Agent, id: string) => agent.get(`/api/v1/service-requests/${id}/tracking`);
const send = (agent: Agent, id: string, patch: Record<string, unknown> = {}) =>
  agent.post(`/api/v1/tracking-sessions/${id}/points`).send({
    clientEventId: randomUUID(),
    recordedAt: new Date().toISOString(),
    latitude: -22.43,
    longitude: -46.95,
    accuracyM: 15,
    ...patch,
  });
const stored = async (sessionId: string) =>
  (await t.db.select().from(trackingPoints).where(eq(trackingPoints.sessionId, sessionId))).length;
const sweep = (inMs: number) => t.app.get(TrackingExpirySweep).run(new Date(Date.now() + inMs));

async function hired(consent: boolean) {
  const { id } = data(await create());
  const quote = data(await offer(id)).quotes[0]?.id ?? '';
  await accept(id, quote).expect(200);
  await provider
    .post(`/api/v1/service-requests/${id}/transitions`)
    .send({
      action: 'on_the_way',
      reason: null,
      ...(consent ? { trackingConsentVersion: '2026-12-18' } : {}),
    })
    .expect(200);
  return id;
}

describe('rastreamento consentido', () => {
  it('sem consentimento não existe sessão, e versão desconhecida é recusada', async () => {
    const id = await hired(false);
    expect((await tracking(customer, id)).status).toBe(404);
    const invalid = await provider
      .post(`/api/v1/service-requests/${id}/transitions`)
      .send({ action: 'on_the_way', reason: null, trackingConsentVersion: '1999-01-01' });
    expect(invalid.status).toBe(422);
  });

  it('só quem consentiu envia; repetir não duplica; estranho não vê', async () => {
    const id = await hired(true);
    const open = session(await tracking(customer, id));
    expect(open).toMatchObject({ status: 'active', canShare: false, position: null });
    expect(session(await tracking(provider, id)).canShare).toBe(true);
    expect((await tracking(stranger, id)).status).toBe(404);
    expect((await send(customer, open.id)).status).toBe(404);
    expect((await send(stranger, open.id)).status).toBe(404);

    const clientEventId = randomUUID();
    await send(provider, open.id, { clientEventId }).expect(200);
    await send(provider, open.id, { clientEventId }).expect(200);
    // Envio colado no anterior é ignorado.
    await send(provider, open.id).expect(200);
    expect(await stored(open.id)).toBe(1);
    const seen = session(await tracking(customer, id));
    expect(seen).toMatchObject({ stale: false, position: { latitude: -22.43 } });

    for (const patch of [
      { latitude: 91 },
      { accuracyM: 900 },
      { recordedAt: new Date(Date.now() - 10 * 60_000).toISOString() },
      { recordedAt: new Date(Date.now() + 10 * 60_000).toISOString() },
    ]) {
      expect((await send(provider, open.id, patch)).status).toBe(422);
    }

    await t.db
      .update(trackingSessions)
      .set({ lastPointAt: new Date(Date.now() - 3 * 60_000) })
      .where(eq(trackingSessions.id, open.id));
    expect(session(await tracking(customer, id)).stale).toBe(true);
  });

  it('chegada encerra a coleta; a posição some depois de 15 minutos', async () => {
    const id = await hired(true);
    const open = session(await tracking(customer, id));
    await send(provider, open.id).expect(200);
    await act(provider, id, 'arrive').expect(200);
    expect(session(await tracking(customer, id))).toMatchObject({
      status: 'arrived',
      canShare: false,
    });
    expect((await send(provider, open.id)).status).toBe(409);
    await t.db
      .update(trackingSessions)
      .set({ endedAt: new Date(Date.now() - 16 * 60_000) })
      .where(eq(trackingSessions.id, open.id));
    expect(session(await tracking(customer, id)).position).toBeNull();
  });

  it('revogar para na hora, não reabre e não impede concluir à mão', async () => {
    const id = await hired(true);
    const open = session(await tracking(customer, id));
    expect((await customer.post(`/api/v1/tracking-sessions/${open.id}/revoke`)).status).toBe(404);
    const revoked = await provider.post(`/api/v1/tracking-sessions/${open.id}/revoke`);
    expect(session(revoked).status).toBe('cancelled');
    expect((await send(provider, open.id)).status).toBe(409);
    for (const action of ['arrive', 'start', 'complete'])
      await act(provider, id, action).expect(200);
    expect(session(await tracking(customer, id)).status).toBe('cancelled');
  });

  it('cancelar o pedido cancela a sessão; 12 h expiram; pontos e metadados saem no prazo', async () => {
    const cancelled = await hired(true);
    await act(customer, cancelled, 'cancel', 'Desisti.').expect(200);
    expect(session(await tracking(customer, cancelled)).status).toBe('cancelled');

    const id = await hired(true);
    const open = session(await tracking(customer, id));
    await send(provider, open.id).expect(200);
    await sweep(13 * HOUR);
    expect(session(await tracking(customer, id)).status).toBe('expired');
    expect(await stored(open.id)).toBe(1);
    await sweep(36 * HOUR);
    expect(await stored(open.id)).toBe(0);
    expect((await tracking(customer, id)).status).toBe(200);
    await sweep(91 * 24 * HOUR);
    expect((await tracking(customer, id)).status).toBe(404);
  });
});

describe('acesso do suporte e avisos de rastreamento', () => {
  const grant = (agent: Agent, sourceId: string, patch: object = {}) =>
    agent.post('/api/v1/admin/tracking-access').send({
      sourceType: 'service_request',
      sourceId,
      caseReference: 'CASO-123',
      justification: 'Cliente relatou que o profissional não chegou.',
      minutes: 15,
      ...patch,
    });
  const notices = async (sourceId: string) =>
    (await t.db.select().from(outboxEvents).where(eq(outboxEvents.aggregateId, sourceId)))
      .filter((row) => row.aggregateType === 'tracking')
      .map((row) => row.eventType)
      .sort();

  it('exige papel, caso, motivo e prazo; audita cada leitura sem coordenadas', async () => {
    const id = await hired(true);
    const open = session(await tracking(customer, id));
    await send(provider, open.id).expect(200);
    for (const agent of [customer, provider, moderator]) {
      expect((await grant(agent, id)).status).toBe(403);
    }
    for (const patch of [{ caseReference: '' }, { justification: 'curto' }, { minutes: 90 }]) {
      expect((await grant(support, id, patch)).status).toBe(422);
    }
    expect((await grant(support, randomUUID())).status).toBe(404);

    const created = await grant(support, id).expect(201);
    const grantId = (created.body as { data: { id: string } }).data.id;
    const read = () => support.get(`/api/v1/admin/tracking-access/${grantId}`);
    expect(session(await read())).toMatchObject({
      status: 'active',
      canShare: false,
      position: { latitude: -22.43 },
    });
    expect((await customer.get(`/api/v1/admin/tracking-access/${grantId}`)).status).toBe(403);

    const entries = await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, open.id));
    expect(entries.map((entry) => entry.action).sort()).toEqual([
      'tracking_access_granted',
      'tracking_access_read',
    ]);
    expect(JSON.stringify(entries)).not.toContain('-22.43');

    await t.db
      .update(trackingAccessGrants)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(trackingAccessGrants.id, grantId));
    expect((await read()).status).toBe(404);
  });

  it('avisa a chegada uma vez e o encerramento antecipado, sem coordenadas', async () => {
    const arrived = await hired(true);
    await send(provider, session(await tracking(customer, arrived)).id).expect(200);
    await act(provider, arrived, 'arrive').expect(200);
    expect(await notices(arrived)).toEqual(['tracking.arrived']);

    const revoked = await hired(true);
    const open = session(await tracking(customer, revoked));
    await provider.post(`/api/v1/tracking-sessions/${open.id}/revoke`).expect(200);
    await provider.post(`/api/v1/tracking-sessions/${open.id}/revoke`).expect(200);
    expect(await notices(revoked)).toEqual(['tracking.ended', 'tracking.ended']);
    const rows = await t.db.select().from(outboxEvents);
    expect(JSON.stringify(rows.map((row) => row.payload))).not.toMatch(/latitude|-22\.43/);
  });
});

describe('rastreamento de agendamento', () => {
  let refs: ShopRefs;
  beforeAll(async () => {
    refs = await createShopRefs(t);
  });
  async function booked() {
    const shop = await createShop(t, refs);
    const res = await customer
      .post('/api/v1/appointments')
      .set('idempotency-key', randomUUID())
      .send({
        businessSlug: shop.slug,
        items: [{ itemId: shop.itemId, quantity: 1 }],
        staffId: null,
        startsAt: at(dateIn(3), '10:00'),
        paymentMethod: 'pix',
        notes: null,
      })
      .expect(201);
    return {
      agent: shop.owner.agent,
      userId: shop.owner.userId,
      id: (res.body as { data: { id: string } }).data.id,
    };
  }
  const move = (agent: Agent, id: string, action: string, extra: object = {}) =>
    agent.post(`/api/v1/appointments/${id}/transitions`).send({ action, reason: null, ...extra });
  const tracking = (agent: Agent, id: string) => agent.get(`/api/v1/appointments/${id}/tracking`);

  it('não há posição antes de sair; iniciar o atendimento encerra e nada novo entra', async () => {
    const { agent, id } = await booked();
    expect((await tracking(customer, id)).status).toBe(404);
    await move(agent, id, 'on_the_way', { trackingConsentVersion: '2026-12-18' }).expect(200);
    const open = session(await tracking(customer, id));
    expect(open.status).toBe('active');
    expect((await tracking(stranger, id)).status).toBe(404);
    await send(agent, open.id).expect(200);
    await move(agent, id, 'start').expect(200);
    expect(session(await tracking(customer, id)).status).toBe('arrived');
    expect((await send(agent, open.id)).status).toBe(409);
    expect(await stored(open.id)).toBe(1);
  });

  it('sessão ainda inativa também cancela ou expira, sem guardar ponto e sem reabrir', async () => {
    const inactive = async () => {
      const { agent, id, userId } = await booked();
      await move(agent, id, 'on_the_way').expect(200);
      const [row] = await t.db
        .insert(trackingSessions)
        .values({
          appointmentId: id,
          createdByUserId: userId,
          expiresAt: new Date(Date.now() + 12 * HOUR),
        })
        .returning();
      return { agent, id, userId, sessionId: row?.id ?? '' };
    };

    const cancelled = await inactive();
    expect((await send(cancelled.agent, cancelled.sessionId)).status).toBe(404);
    await move(customer, cancelled.id, 'cancel', { reason: 'Desisti.' }).expect(200);
    expect(session(await tracking(customer, cancelled.id)).status).toBe('cancelled');
    expect(await stored(cancelled.sessionId)).toBe(0);

    // Revogar antes de começar registra o motivo e o fim.
    const revoked = await inactive();
    await t.db
      .update(trackingSessions)
      .set({ consentGrantedByUserId: revoked.userId })
      .where(eq(trackingSessions.id, revoked.sessionId));
    await revoked.agent.post(`/api/v1/tracking-sessions/${revoked.sessionId}/revoke`).expect(200);
    const [row] = await t.db
      .select()
      .from(trackingSessions)
      .where(eq(trackingSessions.id, revoked.sessionId));
    expect(row).toMatchObject({ status: 'cancelled', revocationReason: 'provider_request' });
    expect(row?.consentRevokedAt).toBeInstanceOf(Date);
    expect(row?.endedAt).toBeInstanceOf(Date);

    const expired = await inactive();
    await sweep(13 * HOUR);
    expect(session(await tracking(customer, expired.id)).status).toBe('expired');
    await move(expired.agent, expired.id, 'start').expect(200);
    expect(session(await tracking(customer, expired.id)).status).toBe('expired');
    expect(await stored(expired.sessionId)).toBe(0);
    // Libera o limite de reservas ativas para os demais casos.
    await move(customer, revoked.id, 'cancel', { reason: 'Fim do teste.' }).expect(200);
    await move(expired.agent, expired.id, 'complete').expect(200);
  });

  it('cancelar o horário cancela a sessão', async () => {
    const { agent, id } = await booked();
    await move(agent, id, 'on_the_way', { trackingConsentVersion: '2026-12-18' }).expect(200);
    await move(customer, id, 'cancel', { reason: 'Desisti.' }).expect(200);
    expect(session(await tracking(customer, id)).status).toBe('cancelled');
  });
});
