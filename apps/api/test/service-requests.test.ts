import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  businessQuoteCategories,
  categories,
  outboxEvents,
  quotes,
  serviceRequests,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import {
  DeliveryError,
  type MemoryPushSender,
  PUSH_SENDER,
} from '../src/modules/notifications/channels.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { RequestExpirySweep } from '../src/modules/quotes/request-expiry.sweep.js';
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

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const data = (res: { body: unknown }) => (res.body as { data: Request }).data;

const body = (patch: Record<string, unknown> = {}) => ({
  businessSlug: slug,
  categorySlug,
  serviceId: null,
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
const read = (agent: Agent, id: string) => agent.get(`/api/v1/service-requests/${id}`);

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owner = await signUpVerified(t);
  provider = owner.agent;
  const session = await signUpVerified(t);
  customer = session.agent;
  await fundCredits(t, session.userId);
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

describe('pedido de orçamento', () => {
  it('valida categoria, endereço, data e não deixa pedir a si mesmo', async () => {
    expect((await create({ categorySlug: 'nao-existe' })).status).toBe(422);
    expect((await create({ address: null })).status).toBe(422);
    expect((await create({ preferredDate: day(-2) })).status).toBe(422);
    expect((await create({}, randomUUID(), provider)).status).toBe(409);
  });

  it('a mesma chave não cria dois pedidos e terceiros não veem', async () => {
    const key = randomUUID();
    const first = data(await create({}, key));
    expect(data(await create({}, key)).id).toBe(first.id);
    expect((await create({ description: 'Outra coisa bem diferente.' }, key)).status).toBe(409);
    const stranger = (await signUpVerified(t)).agent;
    expect((await read(stranger, first.id)).status).toBe(404);
    expect((await act(stranger, first.id, 'cancel', 'motivo')).status).toBe(404);
    expect((await stranger.get(`/api/v1/businesses/${businessId}/service-requests`)).status).toBe(
      404,
    );
  });

  it('o negócio só recebe rua e telefone depois do aceite; o fluxo vai até a conclusão', async () => {
    const { id } = data(await create());
    const seen = data(await read(provider, id));
    expect(seen).toMatchObject({ status: 'viewed', address: null, district: 'Centro' });
    expect(seen.customerPhone).toBeNull();

    const first = data(await offer(id)).quotes[0];
    const key = randomUUID();
    const revised = data(await offer(id, { amountMinor: 30_000 }, key));
    expect(data(await offer(id, { amountMinor: 30_000 }, key)).quotes).toHaveLength(2);
    expect(revised.quotes.map((q) => q.status)).toEqual(['sent', 'superseded']);
    expect((await accept(id, first?.id ?? '')).status).toBe(409);

    const chosen = revised.quotes[0]?.id ?? '';
    expect((await accept(id, chosen, provider)).status).toBe(409);
    const accepted = data(await accept(id, chosen));
    expect(accepted).toMatchObject({ status: 'accepted', acceptedQuoteId: chosen });
    expect(data(await accept(id, chosen)).status).toBe('accepted');
    expect(data(await read(provider, id)).address).toBe('Rua das Flores, 10');
    expect((await offer(id)).status).toBe(409);

    for (const action of ['on_the_way', 'arrive', 'start', 'complete']) {
      expect((await act(provider, id, action)).status).toBe(200);
    }
    const paid = await customer.post(`/api/v1/service-requests/${id}/payment-report`);
    expect(paid.status).toBe(200);
    const dispute = await customer
      .post(`/api/v1/service-requests/${id}/dispute`)
      .send({ reason: 'O serviço ficou incompleto.' });
    expect(data(dispute).actions).toEqual([]);

    const events = await t.db.select().from(outboxEvents);
    expect(events.length).toBeGreaterThan(5);
  });

  it('dois aceites simultâneos de versões diferentes não passam juntos', async () => {
    const { id } = data(await create());
    const first = data(await offer(id)).quotes[0]?.id ?? '';
    const second = data(await offer(id)).quotes[0]?.id ?? '';
    const results = await Promise.all([accept(id, first), accept(id, second)]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    const rows = await t.db.select().from(quotes).where(eq(quotes.serviceRequestId, id));
    expect(rows.filter((row) => row.status === 'accepted')).toHaveLength(1);
  });

  it('o banco recusa aceite apontando para proposta de outro pedido', async () => {
    const mine = data(await create());
    const other = data(await create());
    const foreign = data(await offer(other.id)).quotes[0]?.id ?? '';
    await expect(
      t.db
        .update(serviceRequests)
        .set({ acceptedQuoteId: foreign })
        .where(eq(serviceRequests.id, mine.id)),
    ).rejects.toThrow();
  });

  it('recusa e cancelamento pedem motivo e encerram as propostas', async () => {
    const { id } = data(await create());
    await offer(id);
    expect((await act(provider, id, 'decline')).status).toBe(422);
    const declined = data(await act(provider, id, 'decline', 'Não atendo essa semana.'));
    expect(declined.status).toBe('declined');
    expect(declined.quotes.map((q) => q.status)).toEqual(['rejected']);
    expect((await act(customer, id, 'cancel', 'Desisti.')).status).toBe(409);
  });

  it('falha de envio não bloqueia o fluxo, e o aviso crítico não duplica ao repetir o aceite', async () => {
    const sender = t.app.get<MemoryPushSender>(PUSH_SENDER);
    sender.failures.push(
      ...Array.from({ length: 30 }, () => new DeliveryError('unavailable', true)),
    );
    const { id } = data(await create());
    const quote = data(await offer(id)).quotes[0]?.id ?? '';
    const accepted = await accept(id, quote);
    expect(accepted.status).toBe(200);
    const afterFirst = (await t.db.select().from(outboxEvents)).length;
    expect(data(await accept(id, quote)).status).toBe('accepted');
    // Repetir o aceite não publica o evento de novo.
    expect((await t.db.select().from(outboxEvents)).length).toBe(afterFirst);
    await t.app.get(NotificationPipeline).drain();
    // A tela segue com o estado atual mesmo sem nenhuma entrega.
    expect(data(await read(customer, id)).status).toBe('accepted');
    expect(data(await act(provider, id, 'start')).status).toBe('in_progress');
    sender.failures.length = 0;
  });

  it('a varredura vence propostas e pedidos fora do prazo', async () => {
    const { id } = data(await create());
    await offer(id);
    await t.app.get(RequestExpirySweep).run(new Date(Date.now() + 30 * 86_400_000));
    const after = data(await read(customer, id));
    expect(after.status).toBe('expired');
    expect(after.quotes.map((q) => q.status)).toEqual(['expired']);
    expect(after.actions).toEqual([]);
  });
});
