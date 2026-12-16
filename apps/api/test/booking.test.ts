import { randomUUID } from 'node:crypto';

import type { Appointment } from '@bora-marca/contracts';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  appointments,
  availabilityExceptions,
  availabilityRules,
  businessCapabilities,
  businesses,
  businessMembers,
  categories,
  cities,
  notifications,
  services,
  serviceStaff,
  staffMembers,
} from '../src/database/schema/index.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { toLocalDateTime, zonedToUtc } from '../src/modules/scheduling/zoned-time.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

const ZONE = 'America/Sao_Paulo';
const DAY = 86_400_000;
const SHARED_QUEUE = { timeout: 15_000, interval: 200 };
function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('fixture not created');
  return value;
}
type Account = Awaited<ReturnType<typeof signUpVerified>>;

let t: TestApp;
let pipeline: NotificationPipeline;
let cityId: string;
let categoryId: string;

beforeAll(async () => {
  t = await startTestApp();
  pipeline = t.app.get(NotificationPipeline);
  const [city] = await t.db
    .insert(cities)
    .values({
      name: 'Cidade da Agenda',
      slug: `claims-${randomUUID()}`,
      status: 'active',
      timezone: ZONE,
    })
    .returning({ id: cities.id });
  const [category] = await t.db
    .insert(categories)
    .values({ name: 'Agenda', slug: `agenda-${randomUUID()}`, kind: 'service', isActive: false })
    .returning({ id: categories.id });
  if (!city || !category) throw new Error('fixtures not created');
  cityId = city.id;
  categoryId = category.id;
});
afterAll(async () => {
  await t.close();
});

/** Data civil daqui a `days` dias, no fuso do negócio. */
const dateIn = (days: number) =>
  toLocalDateTime(new Date(Date.now() + days * DAY), ZONE).slice(0, 10);
const at = (date: string, time: string) => zonedToUtc(`${date}T${time}`, ZONE).toISOString();

async function shop(options: { staff?: number; price?: 'fixed' | 'on_request' } = {}) {
  const owner = await signUpVerified(t);
  const slug = `agenda-${randomUUID()}`;
  const [business] = await t.db
    .insert(businesses)
    .values({
      cityId,
      slug,
      name: 'Ateliê da Agenda',
      claimState: 'claimed',
      moderationStatus: 'approved',
    })
    .returning({ id: businesses.id });
  const businessId = must(business).id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: owner.userId, role: 'owner', status: 'active' });
  await t.db.insert(businessCapabilities).values({ businessId, capability: 'scheduled_services' });
  const onRequest = options.price === 'on_request';
  const [service] = await t.db
    .insert(services)
    .values({
      businessId,
      categoryId,
      name: 'Visita técnica',
      slug: 'visita',
      bookingMode: 'scheduled',
      fulfillmentMode: 'at_business',
      priceType: onRequest ? 'on_request' : 'fixed',
      priceMinMinor: onRequest ? null : 9000,
      durationMinutes: 60,
      status: 'published',
    })
    .returning({ id: services.id });
  const serviceId = must(service).id;
  const staffIds: string[] = [];
  for (let index = 0; index < (options.staff ?? 0); index += 1) {
    const [member] = await t.db
      .insert(staffMembers)
      .values({ businessId, displayName: `Profissional ${String(index + 1)}` })
      .returning({ id: staffMembers.id });
    staffIds.push(must(member).id);
    await t.db.insert(serviceStaff).values({ serviceId, staffMemberId: must(member).id });
  }
  await t.db.insert(availabilityRules).values(
    [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      businessId,
      weekday,
      startLocalTime: '08:00',
      endLocalTime: '18:00',
      timezone: ZONE,
    })),
  );
  return { owner, slug, businessId, serviceId, staffIds };
}
type Shop = Awaited<ReturnType<typeof shop>>;

const order = (s: Shop, startsAt: string, staffId: string | null = null) => ({
  businessSlug: s.slug,
  serviceId: s.serviceId,
  staffId,
  startsAt,
  paymentMethod: 'pix',
  notes: null,
});
const post = (account: Account, path: string, body?: object, key: string = randomUUID()) =>
  account.agent.post(`/api/v1/${path}`).set('Idempotency-Key', key).send(body);
const payload = (res: { body: unknown }) => (res.body as { data: unknown }).data;
const data = (res: { body: unknown }) => payload(res) as Appointment;

async function book(s: Shop, startsAt: string) {
  const customer = await signUpVerified(t);
  const res = await post(customer, 'appointments', order(s, startsAt));
  expect(res.status).toBe(201);
  return { customer, appointment: data(res) };
}
const move = (account: Account, id: string, action: string, reason: string | null = null) =>
  post(account, `appointments/${id}/transitions`, { action, reason });
const noticesOf = (userId: string, type: 'appointment_update' | 'appointment_reminder') =>
  t.db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.notificationType, type)));

describe('pedido de horário', () => {
  it('lista os livres e não vende o mesmo horário duas vezes', async () => {
    const s = await shop();
    const date = dateIn(3);
    const slots = () =>
      request(t.app.getHttpServer()).get(
        `/api/v1/profiles/${s.slug}/booking/slots?serviceId=${s.serviceId}&date=${date}`,
      );
    expect((payload(await slots()) as unknown[]).length).toBeGreaterThan(0);

    const rivals = await Promise.all([signUpVerified(t), signUpVerified(t)]);
    const results = await Promise.all(
      rivals.map((account) => post(account, 'appointments', order(s, at(date, '10:00')))),
    );
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);

    const left = (payload(await slots()) as { localStart: string }[]).map(
      (slot) => slot.localStart,
    );
    expect(left).not.toContain(`${date}T10:00`);
    expect(left).not.toContain(`${date}T09:30`);
    expect(left).toContain(`${date}T09:00`);
    expect(left).toContain(`${date}T11:00`);
  });

  it('o banco recusa sobreposição mesmo sem passar pela API', async () => {
    const s = await shop();
    const { appointment } = await book(s, at(dateIn(3), '10:00'));
    const [row] = await t.db.select().from(appointments).where(eq(appointments.id, appointment.id));
    await expect(
      t.db.insert(appointments).values({ ...must(row), id: randomUUID(), idempotencyKey: null }),
    ).rejects.toMatchObject({ cause: { code: '23P01' } });
  });

  it('repete sem duplicar e distribui entre os profissionais', async () => {
    const s = await shop({ staff: 2 });
    const startsAt = at(dateIn(4), '14:00');
    const customer = await signUpVerified(t);
    const key = randomUUID();
    const first = await post(customer, 'appointments', order(s, startsAt), key);
    const again = await post(customer, 'appointments', order(s, startsAt), key);
    expect(data(again).id).toBe(data(first).id);
    expect(
      (await post(customer, 'appointments', order(s, at(dateIn(4), '15:00')), key)).status,
    ).toBe(409);

    const second = await book(s, startsAt);
    expect(second.appointment.staffId).not.toBe(data(first).staffId);
    expect((await post(await signUpVerified(t), 'appointments', order(s, startsAt))).status).toBe(
      409,
    );
  });

  it('guarda o preço da época e sob consulta continua sem valor', async () => {
    const s = await shop({ price: 'on_request' });
    const { customer, appointment } = await book(s, at(dateIn(3), '09:00'));
    expect(appointment).toMatchObject({ priceType: 'on_request', priceMinMinor: null });
    await t.db
      .update(services)
      .set({ name: 'Outro nome', priceType: 'fixed', priceMinMinor: 100 })
      .where(eq(services.id, s.serviceId));
    const later = await customer.agent.get(`/api/v1/appointments/${appointment.id}`);
    expect(data(later)).toMatchObject({
      serviceName: 'Visita técnica',
      priceMinMinor: null,
    });
  });

  it('não entrega o agendamento a quem não participa', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(3), '13:00'));
    const stranger = await signUpVerified(t);
    expect((await stranger.agent.get(`/api/v1/appointments/${appointment.id}`)).status).toBe(404);
    expect((await move(stranger, appointment.id, 'confirm')).status).toBe(404);
    expect(
      (
        await stranger.agent.get(
          `/api/v1/me/businesses/${s.businessId}/agenda?from=${dateIn(3)}&days=1`,
        )
      ).status,
    ).toBe(404);
    expect((await move(customer, appointment.id, 'confirm')).status).toBe(409);
  });
});

describe('confirmação, lembretes e cancelamento', () => {
  it('avisa quem atende, confirma, programa os lembretes e cancela junto', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(5), '11:00'));
    expect(appointment).toMatchObject({ status: 'pending_provider', address: null });
    // A fila é compartilhada com outros arquivos de teste: o aviso pode sair por outro processo.
    await expect
      .poll(async () => {
        await pipeline.drain();
        return (await noticesOf(s.owner.userId, 'appointment_update')).length;
      }, SHARED_QUEUE)
      .toBe(1);

    const confirmed = await move(s.owner, appointment.id, 'confirm');
    expect(data(confirmed)).toMatchObject({ status: 'confirmed', role: 'provider' });
    expect((await move(s.owner, appointment.id, 'confirm')).status).toBe(200);
    const reminders = await noticesOf(customer.userId, 'appointment_reminder');
    expect(reminders.map((item) => item.status)).toEqual(['queued', 'queued']);

    expect((await move(customer, appointment.id, 'cancel')).status).toBe(422);
    const cancelled = await move(customer, appointment.id, 'cancel', 'Imprevisto na família');
    expect(data(cancelled).status).toBe('cancelled');
    for (const item of await noticesOf(customer.userId, 'appointment_reminder')) {
      expect(item.status).toBe('cancelled');
    }
    // O horário volta a ficar livre.
    await book(s, at(dateIn(5), '11:00'));
  });

  it('expira sem resposta e libera a agenda uma única vez', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(2), '16:00'));
    await t.db
      .update(appointments)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(appointments.id, appointment.id));
    await Promise.all([pipeline.run(), pipeline.run()]);
    const current = await customer.agent.get(`/api/v1/appointments/${appointment.id}`);
    expect(data(current).status).toBe('expired');
    await expect
      .poll(async () => {
        await pipeline.drain();
        const notices = await noticesOf(customer.userId, 'appointment_update');
        return notices.map((item) => item.title);
      }, SHARED_QUEUE)
      .toEqual(['Pedido de horário expirou sem resposta']);
    expect((await move(s.owner, appointment.id, 'confirm')).status).toBe(409);
    await book(s, at(dateIn(2), '16:00'));
  });
});

describe('remarcação, equipe e agenda', () => {
  it('mantém o horário até o aceite e substitui sem sobrepor', async () => {
    const s = await shop();
    const date = dateIn(6);
    const { customer, appointment } = await book(s, at(date, '09:00'));
    await move(s.owner, appointment.id, 'confirm');
    await book(s, at(date, '15:00'));

    const taken = await post(s.owner, `appointments/${appointment.id}/reschedule`, {
      startsAt: `${date}T15:00`,
    });
    expect(taken.status).toBe(409);
    const proposed = await post(s.owner, `appointments/${appointment.id}/reschedule`, {
      startsAt: `${date}T11:00`,
    });
    expect(data(proposed)).toMatchObject({
      startsAt: at(date, '09:00'),
      proposal: { startsAt: at(date, '11:00'), byMe: true },
    });
    expect(
      (
        await post(s.owner, `appointments/${appointment.id}/reschedule/decision`, {
          decision: 'accept',
        })
      ).status,
    ).toBe(409);
    const accepted = await post(customer, `appointments/${appointment.id}/reschedule/decision`, {
      decision: 'accept',
    });
    expect(data(accepted)).toMatchObject({
      startsAt: at(date, '11:00'),
      status: 'confirmed',
      proposal: null,
    });
    const queued = (await noticesOf(customer.userId, 'appointment_reminder')).filter(
      (item) => item.status === 'queued',
    );
    expect(queued.map((item) => item.data['startsAt'])).toEqual([
      at(date, '11:00'),
      at(date, '11:00'),
    ]);
    await book(s, at(date, '09:00'));
  });

  it('bloqueio marca conflito sem esconder e a troca de profissional confere a agenda', async () => {
    const s = await shop({ staff: 2 });
    const date = dateIn(7);
    const startsAt = at(date, '10:00');
    const first = await book(s, startsAt);
    const second = await book(s, startsAt);
    expect(
      (
        await post(s.owner, `appointments/${first.appointment.id}/staff`, {
          staffId: second.appointment.staffId,
        })
      ).status,
    ).toBe(409);

    await t.db.insert(availabilityExceptions).values({
      businessId: s.businessId,
      kind: 'closed',
      startsAt: zonedToUtc(`${date}T08:00`, ZONE),
      endsAt: zonedToUtc(`${date}T12:00`, ZONE),
    });
    const agenda = await s.owner.agent.get(
      `/api/v1/me/businesses/${s.businessId}/agenda?from=${date}&days=1`,
    );
    expect(agenda.status).toBe(200);
    expect(
      (payload(agenda) as { appointments: Appointment[] }).appointments.map(
        (item) => item.conflict,
      ),
    ).toEqual([true, true]);
  });

  it('só atende depois da conclusão, e o cliente pode contestar', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(3), '12:00'));
    await move(s.owner, appointment.id, 'confirm');
    expect((await move(s.owner, appointment.id, 'no_show')).status).toBe(409);
    expect((await move(s.owner, appointment.id, 'complete')).status).toBe(409);
    await move(s.owner, appointment.id, 'start');
    const done = await move(s.owner, appointment.id, 'complete');
    expect(data(done).status).toBe('completed');
    const disputed = await post(customer, `appointments/${appointment.id}/dispute`, {
      reason: 'O serviço não foi terminado.',
    });
    expect(data(disputed).disputed).toBe(true);
  });
});
