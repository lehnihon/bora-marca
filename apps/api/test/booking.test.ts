import { randomUUID } from 'node:crypto';

import type { Appointment } from '@bora-marca/contracts';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  adminRoleAssignments,
  appointments,
  availabilityExceptions,
  availabilityRules,
  businessLocations,
  businessMembers,
  notifications,
  items,
  staffMembers,
} from '../src/database/schema/index.js';
import {
  DeliveryError,
  type MemoryPushSender,
  PUSH_SENDER,
} from '../src/modules/notifications/channels.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { AppointmentNotices } from '../src/modules/scheduling/bookings/appointment-notices.js';
import { BookingRepository } from '../src/modules/scheduling/bookings/booking.repository.js';
import { zonedToUtc } from '../src/modules/scheduling/zoned-time.js';
import {
  at,
  createShop,
  createShopRefs,
  dateIn,
  must,
  type Shop,
  type ShopRefs,
  ZONE,
} from './booking-fixtures.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

const SHARED_QUEUE = { timeout: 15_000, interval: 200 };
type Account = Awaited<ReturnType<typeof signUpVerified>>;

let t: TestApp;
let pipeline: NotificationPipeline;
let refs: ShopRefs;

beforeAll(async () => {
  t = await startTestApp();
  pipeline = t.app.get(NotificationPipeline);
  refs = await createShopRefs(t);
});
afterAll(async () => {
  await t.close();
});

const shop = (options?: Parameters<typeof createShop>[2]) => createShop(t, refs, options);

const order = (s: Shop, startsAt: string, staffId: string | null = null) => ({
  businessSlug: s.slug,
  items: [{ itemId: s.itemId, quantity: 1 }],
  staffId,
  startsAt,
  paymentMethod: 'pix',
  notes: null,
});
const post = (account: Account, path: string, body?: object, key: string = randomUUID()) =>
  account.agent.post(`/api/v1/${path}`).set('Idempotency-Key', key).send(body);
const payload = (res: { body: unknown }) => (res.body as { data: unknown }).data;
const data = (res: { body: unknown }) => payload(res) as Appointment;

async function book(s: Shop, startsAt: string, as?: Account) {
  const customer = as ?? (await signUpVerified(t));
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
        `/api/v1/profiles/${s.slug}/booking/slots?items=${s.itemId}:1&date=${date}`,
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

  it('o calendário marca só os dias com horário, pela mesma regra da lista', async () => {
    const s = await shop();
    const get = (path: string) => request(t.app.getHttpServer()).get(`/api/v1/${path}`);
    const [from, closed, to] = [dateIn(2), dateIn(3), dateIn(8)];
    await t.db.insert(availabilityExceptions).values({
      businessId: s.businessId,
      kind: 'closed',
      startsAt: zonedToUtc(`${closed}T00:00`, ZONE),
      endsAt: zonedToUtc(`${dateIn(4)}T00:00`, ZONE),
    });
    const days = (start: string, end: string) =>
      get(`profiles/${s.slug}/booking/days?items=${s.itemId}:1&from=${start}&to=${end}`);
    const open = payload(await days(from, to)) as string[];
    expect(open).not.toContain(closed);
    for (let offset = 2; offset <= 8; offset += 1) {
      const date = dateIn(offset);
      const slots = await get(`profiles/${s.slug}/booking/slots?items=${s.itemId}:1&date=${date}`);
      expect(open.includes(date)).toBe((payload(slots) as unknown[]).length > 0);
    }

    expect(payload(await days(dateIn(-10), dateIn(-1)))).toEqual([]);
    expect(payload(await days(dateIn(91), dateIn(100)))).toEqual([]);
    expect((await days(from, dateIn(60))).status).toBe(422);
    const city = `cities/socorro/availability/days?category=eletrica&from=${from}&to=${to}`;
    expect((await get(city)).status).toBe(401);
  });

  it('regra de outra unidade não abre horário', async () => {
    const s = await shop();
    const units = await t.db
      .insert(businessLocations)
      .values(
        ['Centro', 'Bairro'].map((name, index) => ({
          businessId: s.businessId,
          name,
          timezone: ZONE,
          isPrimary: index === 0,
        })),
      )
      .returning({ id: businessLocations.id });
    const date = dateIn(3);
    const slots = async () =>
      (
        payload(
          await request(t.app.getHttpServer()).get(
            `/api/v1/profiles/${s.slug}/booking/slots?items=${s.itemId}:1&date=${date}`,
          ),
        ) as { localStart: string }[]
      ).map((slot) => slot.localStart);
    await t.db
      .update(availabilityRules)
      .set({ locationId: must(units[1]).id })
      .where(eq(availabilityRules.businessId, s.businessId));
    expect(await slots()).toEqual([]);
    await t.db
      .update(availabilityRules)
      .set({ locationId: must(units[0]).id })
      .where(eq(availabilityRules.businessId, s.businessId));
    expect(await slots()).toContain(`${date}T09:00`);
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
      .update(items)
      .set({ name: 'Outro nome', priceType: 'fixed', priceMinMinor: 100 })
      .where(eq(items.id, s.itemId));
    const later = await customer.agent.get(`/api/v1/appointments/${appointment.id}`);
    expect(data(later)).toMatchObject({
      itemName: 'Visita técnica',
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

describe('limites de reservas', () => {
  it('um por profissional e três no total; cancelar libera e o passado não conta', async () => {
    const shops = [await shop(), await shop(), await shop(), await shop()];
    const customer = await signUpVerified(t);
    const reserve = (index: number, time = '09:00') =>
      post(customer, 'appointments', order(must(shops[index]), at(dateIn(3), time)));

    const first = await reserve(0);
    expect(first.status).toBe(201);
    const sameProvider = await reserve(0, '11:00');
    expect(sameProvider.status).toBe(409);
    // O código estável deixa o app oferecer "cancelar e reservar" sem ler a mensagem.
    expect((sameProvider.body as { error: { code: string } }).error.code).toBe(
      'booking_limit_reached',
    );
    expect((await reserve(1, '11:00')).status).toBe(201);

    // Reservas simultâneas disputam a última vaga: só uma entra.
    const last = await Promise.all([reserve(2, '13:00'), reserve(3, '15:00')]);
    expect(last.map((res) => res.status).sort()).toEqual([201, 409]);

    await move(customer, data(first).id, 'cancel', 'Vou remarcar');
    expect((await reserve(0, '11:00')).status).toBe(201);

    // Horário que já terminou não prende o cliente, mesmo sem baixa do profissional.
    await t.db
      .update(appointments)
      .set({
        startsAt: new Date(Date.now() - 7_200_000),
        endsAt: new Date(Date.now() - 3_600_000),
      })
      .where(eq(appointments.customerUserId, customer.userId));
    expect((await reserve(1, '09:00')).status).toBe(201);
  });
});

describe('pausa por cancelamentos e ausências', () => {
  const rulesPath = '/api/v1/admin/booking-restrictions';
  const code = (res: { body: unknown }) => (res.body as { error: { code: string } }).error.code;

  async function admin() {
    const staff = await signUpVerified(t);
    await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role: 'admin' });
    return staff;
  }

  it('três cancelamentos em 7 dias pausam novas reservas, com a data de volta, e o admin ajusta a regra', async () => {
    const s = await shop();
    const customer = await signUpVerified(t);
    for (let index = 0; index < 3; index += 1) {
      const created = await post(
        customer,
        'appointments',
        order(s, at(dateIn(4 + index), '09:00')),
      );
      expect(created.status).toBe(201);
      await move(customer, data(created).id, 'cancel', 'Mudança de planos');
    }
    const blocked = await post(customer, 'appointments', order(s, at(dateIn(8), '09:00')));
    expect(blocked.status).toBe(409);
    expect(code(blocked)).toBe('booking_restricted');
    expect((blocked.body as { error: { message: string } }).error.message).toMatch(
      /\d{2}\/\d{2}\/\d{4}/,
    );

    // Outra pessoa não é afetada.
    const other = await signUpVerified(t);
    expect((await post(other, 'appointments', order(s, at(dateIn(8), '09:00')))).status).toBe(201);

    const staff = await admin();
    expect((await customer.agent.put(rulesPath).send({})).status).toBe(403);
    const loosened = {
      enabled: true,
      cancellationThreshold: 5,
      cancellationWindowDays: 7,
      noShowThreshold: 2,
      noShowWindowDays: 30,
      pauseDays: 7,
    };
    expect((await staff.agent.put(rulesPath).send(loosened)).status).toBe(200);
    expect((await post(customer, 'appointments', order(s, at(dateIn(9), '09:00')))).status).toBe(
      201,
    );
    // Desligar a regra libera mesmo com o limite batido.
    const off = { ...loosened, cancellationThreshold: 1, enabled: false };
    expect((await staff.agent.put(rulesPath).send(off)).status).toBe(200);
    expect((await post(customer, 'appointments', order(s, at(dateIn(10), '09:00')))).status).toBe(
      409,
    );
    expect((await staff.agent.put(rulesPath).send({ ...off, pauseDays: 0 })).status).toBe(422);
    await staff.agent.put(rulesPath).send({ ...loosened, cancellationThreshold: 3 });
  });

  it('duas ausências registradas pelo profissional pausam por 7 dias', async () => {
    const s = await shop();
    const customer = await signUpVerified(t);
    const hour = new Date();
    for (let index = 0; index < 2; index += 1) {
      const created = await post(
        customer,
        'appointments',
        order(s, at(dateIn(4 + index), '09:00')),
      );
      expect(created.status).toBe(201);
      const id = data(created).id;
      // Ausência só vale depois do horário: o teste recua o atendimento para o passado.
      await t.db
        .update(appointments)
        .set({
          startsAt: new Date(hour.getTime() - 7_200_000),
          endsAt: new Date(hour.getTime() - 3_600_000),
        })
        .where(eq(appointments.id, id));
      expect((await move(s.owner, id, 'no_show')).status).toBe(200);
    }
    const blocked = await post(customer, 'appointments', order(s, at(dateIn(8), '09:00')));
    expect(code(blocked)).toBe('booking_restricted');
  });
});

describe('confirmação, lembretes e cancelamento', () => {
  it('avisa quem atende, confirma, programa os lembretes e cancela junto', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(5), '11:00'));
    expect(appointment).toMatchObject({ status: 'confirmed' });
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

  it('quem atende recebe só o de 1 hora, que sai no silêncio; desligar o push mantém o alerta', async () => {
    const s = await shop();
    const off = await signUpVerified(t);
    await off.agent
      .put('/api/v1/me/notification-preferences')
      .send({ reminders: { push: { enabled: false, offsetsMinutes: [60] } } })
      .expect(200);
    const { appointment } = await book(s, at(dateIn(5), '08:00'), off);
    await pipeline.drain();
    const toProvider = await noticesOf(s.owner.userId, 'appointment_reminder');
    expect(toProvider.map((item) => [item.title, item.scheduledFor.toISOString()])).toEqual([
      ['Atendimento em 1 hora', zonedToUtc(`${dateIn(5)}T07:00`, ZONE).toISOString()],
    ]);
    expect(toProvider[0]?.body).toContain('Pessoa · ');
    expect(await noticesOf(off.userId, 'appointment_reminder')).toHaveLength(2);
    await move(off, appointment.id, 'cancel', 'Imprevisto na família');
  });

  it('expira sem resposta e libera a agenda uma única vez', async () => {
    // Só linhas antigas, de antes da confirmação imediata, ainda ficam aguardando resposta.
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(2), '16:00'));
    await t.db
      .update(appointments)
      .set({ status: 'pending_provider', expiresAt: new Date(Date.now() - 1000) })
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
      .toContain('Pedido de horário expirou sem resposta');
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
    // O cliente é avisado do início, uma única vez.
    await move(s.owner, appointment.id, 'start');
    await expect
      .poll(
        async () =>
          (await t.db.select().from(notifications).where(eq(notifications.userId, customer.userId)))
            .map((notice) => notice.title)
            .filter((title) => title === 'Atendimento iniciado'),
        { timeout: 15_000, interval: 250 },
      )
      .toHaveLength(1);
    // Passou do fim e está em atendimento: não fica "aguardando atualização".
    await t.db
      .update(appointments)
      .set({ startsAt: new Date(Date.now() - 7_200_000), endsAt: new Date(Date.now() - 3_600_000) })
      .where(eq(appointments.id, appointment.id));
    const late = await s.owner.agent.get(`/api/v1/appointments/${appointment.id}`);
    expect(data(late)).toMatchObject({ status: 'in_progress', awaitingUpdate: false });
    const done = await move(s.owner, appointment.id, 'complete');
    // Dar baixa declara o pagamento recebido por quem atende.
    expect(data(done)).toMatchObject({
      status: 'completed',
      paymentStatus: 'reported_paid',
      paymentReportedBy: 'provider',
    });
    const disputed = await post(customer, `appointments/${appointment.id}/dispute`, {
      reason: 'O serviço não foi terminado.',
    });
    expect(data(disputed).disputed).toBe(true);
  });
});

describe('escopos, filtros e alertas de quem administra', () => {
  const agendaOf = (account: Account, businessId: string, query: string) =>
    account.agent.get(`/api/v1/me/businesses/${businessId}/agenda?${query}`);
  const appointmentIds = (res: { body: unknown }) =>
    (payload(res) as { appointments: Appointment[] }).appointments.map((item) => item.id);

  it('filtra a agenda por serviço e unidade', async () => {
    const s = await shop();
    const date = dateIn(8);
    const { appointment } = await book(s, at(date, '10:00'));
    const all = await agendaOf(s.owner, s.businessId, `from=${date}&days=1`);
    expect(payload(all)).toMatchObject({ items: [{ id: s.itemId }], locations: [] });
    expect(
      appointmentIds(
        await agendaOf(s.owner, s.businessId, `from=${date}&days=1&itemId=${s.itemId}`),
      ),
    ).toEqual([appointment.id]);
    for (const filter of [`itemId=${randomUUID()}`, `locationId=${randomUUID()}`]) {
      expect(
        appointmentIds(await agendaOf(s.owner, s.businessId, `from=${date}&days=1&${filter}`)),
      ).toEqual([]);
    }
  });

  it('o profissional vê só o que é dele e não mexe nos alertas', async () => {
    const s = await shop({ staff: 2 });
    const date = dateIn(8);
    const staff = await signUpVerified(t);
    const [linked] = await t.db
      .select({ id: staffMembers.id })
      .from(staffMembers)
      .where(eq(staffMembers.businessId, s.businessId));
    await t.db.insert(businessMembers).values({
      businessId: s.businessId,
      userId: staff.userId,
      role: 'staff',
      status: 'active',
    });
    await t.db
      .update(staffMembers)
      .set({ userId: staff.userId })
      .where(eq(staffMembers.id, must(linked).id));
    // Os dois profissionais ficam ocupados no mesmo horário; o do vínculo é um deles.
    const both = [await book(s, at(date, '09:00')), await book(s, at(date, '09:00'))];
    const first = must(both.find((item) => item.appointment.staffId === must(linked).id));

    const mine = await agendaOf(staff, s.businessId, `from=${date}&days=1`);
    expect(appointmentIds(mine)).toEqual([first.appointment.id]);
    expect(payload(mine)).toMatchObject({ canSeeAll: false, operationalAlerts: null });
    const path = `/api/v1/me/businesses/${s.businessId}/operational-alerts`;
    expect((await staff.agent.put(path).send({ enabled: true })).status).toBe(404);

    // Sem alerta, quem administra não duplica o lembrete do profissional com conta.
    await move(s.owner, first.appointment.id, 'confirm');
    const remindersTo = async (userId: string) =>
      (await noticesOf(userId, 'appointment_reminder')).filter((item) => item.status === 'queued');
    expect((await remindersTo(staff.userId)).length).toBeGreaterThan(0);
    // O gestor só tem lembretes do atendimento do profissional sem conta.
    const ownerReminders = await remindersTo(s.owner.userId);
    expect(JSON.stringify(ownerReminders)).not.toContain(first.appointment.id);

    expect((await s.owner.agent.put(path).send({ enabled: true })).status).toBe(200);
    const third = await book(s, at(dateIn(9), '09:00'));
    await t.db
      .update(appointments)
      .set({ staffMemberId: first.appointment.staffId })
      .where(eq(appointments.id, third.appointment.id));
    await move(s.owner, third.appointment.id, 'confirm');
    expect((await remindersTo(s.owner.userId)).length).toBeGreaterThan(0);
  });

  it('confirmações e aceites simultâneos têm um só efeito', async () => {
    const s = await shop();
    const date = dateIn(9);
    const { customer, appointment } = await book(s, at(date, '10:00'));
    const confirmations = await Promise.all([
      move(s.owner, appointment.id, 'confirm'),
      move(s.owner, appointment.id, 'confirm'),
    ]);
    expect(confirmations.map((res) => res.status)).toEqual([200, 200]);
    expect(await noticesOf(customer.userId, 'appointment_reminder')).toHaveLength(2);

    await post(s.owner, `appointments/${appointment.id}/reschedule`, {
      startsAt: `${date}T14:00`,
    });
    const decide = () =>
      post(customer, `appointments/${appointment.id}/reschedule/decision`, { decision: 'accept' });
    const decisions = await Promise.all([decide(), decide()]);
    expect(decisions.map((res) => res.status).sort()).toEqual([200, 409]);
    const queued = (await noticesOf(customer.userId, 'appointment_reminder')).filter(
      (item) => item.status === 'queued',
    );
    expect(queued).toHaveLength(2);
  });

  it('preço fixo, a partir de e em faixa ficam como eram, até a conclusão', async () => {
    const s = await shop();
    const cases = [
      { priceType: 'fixed', priceMinMinor: 9000, priceMaxMinor: null },
      { priceType: 'from', priceMinMinor: 5000, priceMaxMinor: null },
      { priceType: 'range', priceMinMinor: 5000, priceMaxMinor: 12000 },
      { priceType: 'on_request', priceMinMinor: null, priceMaxMinor: null },
    ] as const;
    for (const [index, price] of cases.entries()) {
      await t.db.update(items).set(price).where(eq(items.id, s.itemId));
      const { appointment } = await book(
        s,
        at(dateIn(10), `${String(8 + index * 2).padStart(2, '0')}:00`),
      );
      expect(appointment).toMatchObject(price);
      await t.db
        .update(items)
        .set({ priceType: 'fixed', priceMinMinor: 1, priceMaxMinor: null })
        .where(eq(items.id, s.itemId));
      await move(s.owner, appointment.id, 'confirm');
      await move(s.owner, appointment.id, 'start');
      const done = await move(s.owner, appointment.id, 'complete');
      expect(data(done)).toMatchObject({ ...price, status: 'completed' });
    }
  });

  it('falha de envio não impede consultar nem cancelar', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(11), '10:00'));
    const sender = t.app.get<MemoryPushSender>(PUSH_SENDER);
    sender.failures.push(
      ...Array.from({ length: 10 }, () => new DeliveryError('unavailable', true)),
    );
    await move(s.owner, appointment.id, 'confirm');
    await pipeline.drain();
    expect((await customer.agent.get(`/api/v1/appointments/${appointment.id}`)).status).toBe(200);
    const cancelled = await move(customer, appointment.id, 'cancel', 'Mudança de planos');
    expect(data(cancelled).status).toBe('cancelled');
    sender.failures.length = 0;
  });

  it('confirmado dentro de 1 hora recebe um único aviso imediato, mesmo repetido', async () => {
    const s = await shop();
    const { customer, appointment } = await book(s, at(dateIn(12), '10:00'));
    const notices = t.app.get(AppointmentNotices);
    const bookings = t.app.get(BookingRepository);
    // Meio-dia no fuso do destinatário, fora do horário silencioso; o atendimento é em 30 minutos.
    const now = zonedToUtc(`${dateIn(1)}T12:00`, ZONE);
    const startsAt = new Date(now.getTime() + 30 * 60_000);
    const [row] = await t.db
      .update(appointments)
      .set({ status: 'confirmed', startsAt, endsAt: new Date(startsAt.getTime() + 3_600_000) })
      .where(eq(appointments.id, appointment.id))
      .returning();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await bookings.transaction((tx) =>
        notices.scheduleReminders(must(row), tx, ['customer'], now),
      );
    }
    // Além dos programados na reserva, só um aviso imediato.
    const reminders = (await noticesOf(customer.userId, 'appointment_reminder')).filter(
      (item) => item.scheduledFor.getTime() === now.getTime(),
    );
    expect(reminders).toHaveLength(1);
  });
});

describe('concorrência, limites e acesso cruzado', () => {
  it('[início, fim): o horário vizinho cabe e o que invade é recusado', async () => {
    const s = await shop();
    const date = dateIn(11);
    await book(s, at(date, '10:00'));
    const ask = async (time: string) =>
      (await post(await signUpVerified(t), 'appointments', order(s, at(date, time)))).status;
    expect(await ask('10:30')).toBe(409);
    expect(await ask('09:30')).toBe(409);
    expect(await ask('11:00')).toBe(201);
    expect(await ask('09:00')).toBe(201);
  });

  it('a agenda corta o dia no fuso do negócio, não em UTC', async () => {
    const s = await shop();
    const date = dateIn(12);
    const { appointment } = await book(s, at(date, '10:00'));
    const late = zonedToUtc(`${date}T23:30`, ZONE);
    await t.db
      .update(appointments)
      .set({ startsAt: late, endsAt: new Date(late.getTime() + 20 * 60_000) })
      .where(eq(appointments.id, appointment.id));
    const listed = async (from: string) =>
      (
        payload(
          await s.owner.agent.get(
            `/api/v1/me/businesses/${s.businessId}/agenda?from=${from}&days=1`,
          ),
        ) as { appointments: Appointment[] }
      ).appointments.map((item) => item.id);
    expect(await listed(date)).toContain(appointment.id);
    expect(await listed(dateIn(13))).not.toContain(appointment.id);
  });

  it('duas trocas simultâneas para o mesmo profissional livre: só uma passa', async () => {
    const s = await shop({ staff: 3 });
    const startsAt = at(dateIn(14), '10:00');
    const first = await book(s, startsAt);
    const second = await book(s, startsAt);
    const busy = [first.appointment.staffId, second.appointment.staffId];
    const free = s.staffIds.find((id) => !busy.includes(id));
    const results = await Promise.all(
      [first, second].map((item) =>
        post(s.owner, `appointments/${item.appointment.id}/staff`, { staffId: free }),
      ),
    );
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
  });

  it('dois aceites simultâneos para o mesmo horário não geram sobreposição', async () => {
    const s = await shop();
    const date = dateIn(15);
    const first = await book(s, at(date, '09:00'));
    const second = await book(s, at(date, '11:00'));
    for (const item of [first, second]) {
      const proposed = await post(s.owner, `appointments/${item.appointment.id}/reschedule`, {
        startsAt: `${date}T15:00`,
      });
      expect(proposed.status).toBe(200);
    }
    const results = await Promise.all(
      [first, second].map((item) =>
        post(item.customer, `appointments/${item.appointment.id}/reschedule/decision`, {
          decision: 'accept',
        }),
      ),
    );
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    const at15 = await t.db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.businessId, s.businessId),
          eq(appointments.startsAt, zonedToUtc(`${date}T15:00`, ZONE)),
        ),
      );
    expect(at15).toHaveLength(1);
  });

  it('outro dono e desconhecido não leem a agenda nem mexem no horário', async () => {
    const s = await shop({ staff: 2 });
    const rival = await shop();
    const date = dateIn(16);
    const { appointment } = await book(s, at(date, '10:00'));
    for (const intruder of [rival.owner, await signUpVerified(t)]) {
      const agenda = await intruder.agent.get(
        `/api/v1/me/businesses/${s.businessId}/agenda?from=${date}&days=1`,
      );
      expect(agenda.status).toBe(404);
      const attempts = await Promise.all([
        move(intruder, appointment.id, 'cancel', 'Tentativa indevida'),
        post(intruder, `appointments/${appointment.id}/reschedule`, { startsAt: `${date}T14:00` }),
        post(intruder, `appointments/${appointment.id}/staff`, { staffId: s.staffIds[0] }),
        post(intruder, `appointments/${appointment.id}/dispute`, {
          reason: 'Tentativa de contestação indevida',
        }),
      ]);
      expect(attempts.map((res) => res.status)).toEqual([404, 404, 404, 404]);
    }
  });
});
