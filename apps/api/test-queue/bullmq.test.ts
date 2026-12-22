import { randomBytes, randomUUID } from 'node:crypto';

import type { Appointment } from '@bora-marca/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  appointments,
  categories,
  orders,
  products,
  notificationDeliveries,
  notifications,
  trackingPoints,
  trackingSessions,
} from '../src/database/schema/index.js';
import {
  DeliveryError,
  type MemoryPushSender,
  PUSH_SENDER,
} from '../src/modules/notifications/channels.js';
import { DeliveryProcessor } from '../src/modules/notifications/delivery-processor.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository.js';
import { OutboxDispatcher } from '../src/modules/notifications/outbox-dispatcher.js';
import {
  type BullMqPipelineQueue,
  PIPELINE_QUEUE,
} from '../src/modules/notifications/queue/pipeline-queue.js';
import { QueueConsumer } from '../src/modules/notifications/queue/queue-consumer.js';
import { AppointmentNotices } from '../src/modules/scheduling/bookings/appointment-notices.js';
import { BookingRepository } from '../src/modules/scheduling/bookings/booking.repository.js';
import {
  at,
  createShop,
  createShopRefs,
  dateIn,
  must,
  type ShopRefs,
} from '../test/booking-fixtures.js';
import { signUpVerified, startTestApp, type TestApp } from '../test/helpers.js';

const redisUrl = process.env.REDIS_URL;
const WAIT = { timeout: 30_000, interval: 250 };

/** Dois processos: o mesmo banco, o mesmo Redis e a mesma chave, cada um com seu consumidor. */
let first: TestApp;
let second: TestApp;
let queue: BullMqPipelineQueue;
let refs: ShopRefs;

beforeAll(async () => {
  if (!redisUrl) throw new Error('Testes de fila exigem Redis real: defina REDIS_URL.');
  const settings = {
    QUEUE_DRIVER: 'bullmq',
    REDIS_URL: redisUrl,
    QUEUE_PREFIX: `test-${randomBytes(6).toString('hex')}`,
    BETTER_AUTH_SECRET: `test_secret_${randomBytes(24).toString('hex')}`,
  };
  first = await startTestApp(settings);
  second = await startTestApp(settings);
  queue = first.app.get<BullMqPipelineQueue>(PIPELINE_QUEUE);
  refs = await createShopRefs(first);
  await first.app.get(QueueConsumer).start();
  await second.app.get(QueueConsumer).start();
});
afterAll(async () => {
  await queue.queue.pause();
  await queue.queue.obliterate({ force: true });
  await second.close();
  await first.close();
});

const pushes = () =>
  [first, second].flatMap((app) => app.app.get<MemoryPushSender>(PUSH_SENDER).sent);
const sentTo = (token: string) => pushes().filter((message) => message.token === token);
const failNext = (times: number) => {
  for (const app of [first, second]) {
    const sender = app.app.get<MemoryPushSender>(PUSH_SENDER);
    sender.failures.push(
      ...Array.from({ length: times }, () => new DeliveryError('unavailable', true)),
    );
  }
};

async function person() {
  const account = await signUpVerified(first);
  const token = `ExponentPushToken[${randomUUID()}]`;
  await account.agent
    .post('/api/v1/me/device-tokens')
    .send({ platform: 'android', token, deviceName: null });
  return { ...account, token };
}

/** Aviso crítico direto, sem passar por um fluxo de domínio. */
async function notify(userId: string, subject: string, scheduledFor?: Date) {
  const repo = first.app.get(NotificationsRepository);
  const dispatcher = first.app.get(OutboxDispatcher);
  await repo.transaction((tx) =>
    dispatcher.notify(
      {
        userId,
        type: 'security',
        critical: true,
        title: 'Aviso de teste',
        body: 'Conteúdo de teste.',
        data: { subject },
        cityId: null,
        deduplicationKey: subject,
        ...(scheduledFor ? { scheduledFor } : {}),
      },
      new Date(),
      tx,
    ),
  );
  first.app.get(NotificationPipeline).kick();
}

const pushDeliveryOf = async (userId: string) => {
  const [row] = await first.db
    .select({ delivery: notificationDeliveries })
    .from(notificationDeliveries)
    .innerJoin(notifications, eq(notifications.id, notificationDeliveries.notificationId))
    .where(and(eq(notifications.userId, userId), eq(notificationDeliveries.channel, 'push')));
  return row?.delivery;
};
const statusOf = async (userId: string) => (await pushDeliveryOf(userId))?.status;
const makeDue = (id: string) =>
  first.db
    .update(notificationDeliveries)
    .set({ nextAttemptAt: new Date(Date.now() - 1000) })
    .where(eq(notificationDeliveries.id, id));

describe('fila BullMQ com Redis real', () => {
  it('dois consumidores entregam cada aviso uma única vez', async () => {
    const people = await Promise.all(Array.from({ length: 8 }, () => person()));
    await Promise.all(people.map((user) => notify(user.userId, `once:${user.userId}`)));
    await Promise.all(people.map((user) => queue.requestScan().then(() => user)));
    await expect
      .poll(async () => Promise.all(people.map((user) => statusOf(user.userId))), WAIT)
      .toEqual(people.map(() => 'sent'));
    expect(people.map((user) => sentTo(user.token).length)).toEqual(people.map(() => 1));
  });

  it('falha transitória espera o recuo e tenta de novo, sem travar as outras', async () => {
    const unlucky = await person();
    failNext(1);
    await notify(unlucky.userId, `retry:${unlucky.userId}`);
    await expect.poll(() => statusOf(unlucky.userId), WAIT).toBe('retrying');
    const waiting = await pushDeliveryOf(unlucky.userId);
    expect(waiting?.nextAttemptAt.getTime()).toBeGreaterThan(Date.now() + 30_000);
    for (const app of [first, second]) {
      app.app.get<MemoryPushSender>(PUSH_SENDER).failures.length = 0;
    }

    const other = await person();
    await notify(other.userId, `other:${other.userId}`);
    await expect.poll(() => statusOf(other.userId), WAIT).toBe('sent');
    expect(await statusOf(unlucky.userId)).toBe('retrying');

    await makeDue(waiting?.id ?? '');
    await expect.poll(() => statusOf(unlucky.userId), WAIT).toBe('sent');
    expect((await pushDeliveryOf(unlucky.userId))?.attemptCount).toBe(2);
  });

  it('erro no job é refeito pelo BullMQ', async () => {
    const user = await person();
    const spies = [first, second].map((app) =>
      vi
        .spyOn(app.app.get(DeliveryProcessor), 'processOne')
        .mockRejectedValueOnce(new Error('database unavailable')),
    );
    await notify(user.userId, `job:${user.userId}`);
    await expect.poll(() => statusOf(user.userId), WAIT).toBe('sent');
    expect(sentTo(user.token)).toHaveLength(1);
    for (const spy of spies) spy.mockRestore();
  });

  it('recupera a entrega de um processo que morreu no meio', async () => {
    const user = await person();
    await notify(user.userId, `crash:${user.userId}`, new Date(Date.now() + 3_600_000));
    const delivery = await pushDeliveryOf(user.userId);
    await first.db
      .update(notificationDeliveries)
      .set({ status: 'sending', updatedAt: new Date(Date.now() - 3_600_000) })
      .where(eq(notificationDeliveries.id, delivery?.id ?? ''));
    await expect.poll(() => statusOf(user.userId), WAIT).toBe('sent');
  });

  it('aviso futuro só sai quando vence, e o cancelado nunca', async () => {
    const [due, cancelled] = [await person(), await person()];
    const later = new Date(Date.now() + 4_000);
    await notify(due.userId, `due:${due.userId}`, later);
    await notify(cancelled.userId, `gone:${cancelled.userId}`, later);
    const repo = first.app.get(NotificationsRepository);
    await repo.transaction((tx) =>
      repo.cancelBySubject(`gone:${cancelled.userId}`, ['security'], tx),
    );
    expect(sentTo(due.token)).toHaveLength(0);
    await expect.poll(() => statusOf(due.userId), WAIT).toBe('sent');
    expect(Date.now()).toBeGreaterThanOrEqual(later.getTime());
    expect(sentTo(cancelled.token)).toHaveLength(0);
  });
});

describe('agendamentos na fila real', () => {
  async function book(startsInDays: number) {
    const shop = await createShop(first, refs);
    const customer = await person();
    const res = await customer.agent
      .post('/api/v1/appointments')
      .set('Idempotency-Key', randomUUID())
      .send({
        businessSlug: shop.slug,
        serviceId: shop.serviceId,
        staffId: null,
        startsAt: at(dateIn(startsInDays), '10:00'),
        paymentMethod: 'pix',
        notes: null,
      });
    expect(res.status).toBe(201);
    return { shop, customer, id: (res.body as { data: Appointment }).data.id };
  }

  it('expira o pedido sem resposta pela varredura periódica', async () => {
    const { id } = await book(3);
    await first.db
      .update(appointments)
      // A reserva online nasce confirmada; só linhas antigas ainda aguardam resposta e expiram.
      .set({ status: 'pending_provider', expiresAt: new Date(Date.now() - 1000) })
      .where(eq(appointments.id, id));
    await expect
      .poll(async () => {
        const [row] = await first.db.select().from(appointments).where(eq(appointments.id, id));
        return row?.status;
      }, WAIT)
      .toBe('expired');
  });

  it('vence o rastreamento esquecido pela varredura periódica', async () => {
    const { shop, id } = await book(3);
    await shop.owner.agent
      .post(`/api/v1/appointments/${id}/transitions`)
      .send({ action: 'on_the_way', reason: null, trackingConsentVersion: '2026-12-18' })
      .expect(200);
    const bySource = eq(trackingSessions.appointmentId, id);
    await first.db
      .update(trackingSessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(bySource);
    await expect
      .poll(async () => (await first.db.select().from(trackingSessions).where(bySource))[0], WAIT)
      .toMatchObject({ status: 'expired' });

    // Retenção pela mesma varredura repetida: primeiro os pontos, depois os metadados.
    const [row] = await first.db.select().from(trackingSessions).where(bySource);
    const sessionId = row?.id ?? '';
    await first.db.insert(trackingPoints).values({
      sessionId,
      sequenceNo: 1,
      clientEventId: randomUUID(),
      recordedAt: new Date(),
      latitude: -22.43,
      longitude: -46.95,
      accuracyM: 10,
    });
    await first.db
      .update(trackingSessions)
      .set({ retentionUntil: new Date(Date.now() - 1000) })
      .where(bySource);
    const points = () =>
      first.db.select().from(trackingPoints).where(eq(trackingPoints.sessionId, sessionId));
    await expect.poll(points, WAIT).toHaveLength(0);
    await first.db
      .update(trackingSessions)
      .set({ endedAt: new Date(Date.now() - 91 * 86_400_000) })
      .where(bySource);
    await expect
      .poll(() => first.db.select().from(trackingSessions).where(bySource), WAIT)
      .toHaveLength(0);
  });

  it('entrega o lembrete válido e descarta o de horário que mudou', async () => {
    const kept = await book(4);
    const moved = await book(5);
    for (const item of [kept, moved]) {
      const res = await item.shop.owner.agent
        .post(`/api/v1/appointments/${item.id}/transitions`)
        .send({ action: 'confirm', reason: null });
      expect(res.status).toBe(200);
    }
    // Mudança direta no banco: o job antigo tem de ser barrado pela revalidação.
    await first.db
      .update(appointments)
      .set({ startsAt: new Date(at(dateIn(5), '15:00')), endsAt: new Date(at(dateIn(5), '16:00')) })
      .where(eq(appointments.id, moved.id));

    const reminders = async (userId: string) =>
      first.db
        .select({ id: notificationDeliveries.id, status: notificationDeliveries.status })
        .from(notificationDeliveries)
        .innerJoin(notifications, eq(notifications.id, notificationDeliveries.notificationId))
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.notificationType, 'appointment_reminder'),
          ),
        );
    const all = [
      ...(await reminders(kept.customer.userId)),
      ...(await reminders(moved.customer.userId)),
    ];
    await first.db
      .update(notificationDeliveries)
      .set({ nextAttemptAt: new Date(Date.now() - 1000) })
      .where(
        inArray(
          notificationDeliveries.id,
          all.map((row) => row.id),
        ),
      );
    await expect
      .poll(async () => {
        const rows = await reminders(moved.customer.userId);
        return rows.every((row) => row.status === 'suppressed');
      }, WAIT)
      .toBe(true);
    await expect
      .poll(async () => {
        const rows = await reminders(kept.customer.userId);
        return rows.length > 0 && rows.every((row) => row.status === 'sent');
      }, WAIT)
      .toBe(true);
  });

  const reminderRows = (userId: string) =>
    first.db
      .select({
        id: notificationDeliveries.id,
        status: notificationDeliveries.status,
        channel: notificationDeliveries.channel,
        notificationId: notificationDeliveries.notificationId,
      })
      .from(notificationDeliveries)
      .innerJoin(notifications, eq(notifications.id, notificationDeliveries.notificationId))
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.notificationType, 'appointment_reminder'),
        ),
      );
  const confirm = async (item: Awaited<ReturnType<typeof book>>) => {
    const res = await item.shop.owner.agent
      .post(`/api/v1/appointments/${item.id}/transitions`)
      .send({ action: 'confirm', reason: null });
    expect(res.status).toBe(200);
  };
  const release = async (userId: string) => {
    const rows = await reminderRows(userId);
    await first.db
      .update(notificationDeliveries)
      .set({ nextAttemptAt: new Date(Date.now() - 1000) })
      .where(
        and(
          inArray(
            notificationDeliveries.id,
            rows.map((row) => row.id),
          ),
          eq(notificationDeliveries.status, 'pending'),
        ),
      );
  };

  it('lembrete cancelado nunca vira enviado, e quem não tem aparelho fica só na caixa interna', async () => {
    const cancelled = await book(6);
    await confirm(cancelled);
    const res = await cancelled.customer.agent
      .post(`/api/v1/appointments/${cancelled.id}/transitions`)
      .send({ action: 'cancel', reason: 'Mudança de planos' });
    expect(res.status).toBe(200);

    const without = await book(7);
    // O profissional dono não registrou aparelho: o aviso fica na caixa interna, sem nenhuma entrega (ADR 0020).
    await confirm(without);
    await release(cancelled.customer.userId);
    const inbox = await first.db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, without.shop.owner.userId),
          eq(notifications.notificationType, 'appointment_reminder'),
        ),
      );
    expect(inbox.length).toBeGreaterThan(0);
    expect(await reminderRows(without.shop.owner.userId)).toEqual([]);
    expect(
      (await reminderRows(cancelled.customer.userId)).filter((row) => row.status === 'sent'),
    ).toEqual([]);
  });

  it('depois do início o lembrete é descartado', async () => {
    const item = await book(8);
    await confirm(item);
    const started = new Date(Date.now() - 60_000);
    await first.db
      .update(appointments)
      .set({ startsAt: started, endsAt: new Date(started.getTime() + 3_600_000) })
      .where(eq(appointments.id, item.id));
    await release(item.customer.userId);
    await expect
      .poll(async () => {
        const rows = await reminderRows(item.customer.userId);
        return rows.length > 0 && rows.every((row) => row.status === 'suppressed');
      }, WAIT)
      .toBe(true);
  });

  it('troca de profissional move o lembrete de quem atende e preserva o do cliente', async () => {
    const shop = await createShop(first, refs, { staff: 2 });
    const customer = await person();
    // Sem aparelho não há entrega para acompanhar, então o dono registra um antes da reserva.
    await shop.owner.agent
      .post('/api/v1/me/device-tokens')
      .send({ platform: 'android', token: `ExponentPushToken[${randomUUID()}]`, deviceName: null });
    const created = await customer.agent
      .post('/api/v1/appointments')
      .set('Idempotency-Key', randomUUID())
      .send({
        businessSlug: shop.slug,
        serviceId: shop.serviceId,
        staffId: shop.staffIds[0],
        startsAt: at(dateIn(9), '10:00'),
        paymentMethod: 'pix',
        notes: null,
      });
    const id = (created.body as { data: Appointment }).data.id;
    await confirm({ shop, customer, id });
    const before = await reminderRows(shop.owner.userId);
    const customerBefore = await reminderRows(customer.userId);
    const res = await shop.owner.agent
      .post(`/api/v1/appointments/${id}/staff`)
      .send({ staffId: shop.staffIds[1] });
    expect(res.status).toBe(200);

    await release(shop.owner.userId);
    await release(customer.userId);
    await expect
      .poll(async () => {
        const rows = await reminderRows(customer.userId);
        return rows.length > 0 && rows.every((row) => row.status === 'sent');
      }, WAIT)
      .toBe(true);
    expect((await reminderRows(customer.userId)).map((row) => row.id).sort()).toEqual(
      customerBefore.map((row) => row.id).sort(),
    );
    const after = await reminderRows(shop.owner.userId);
    const old = new Set(before.map((row) => row.id));
    expect(after.filter((row) => old.has(row.id) && row.status === 'sent')).toEqual([]);
    expect(after.filter((row) => !old.has(row.id)).length).toBeGreaterThan(0);
  });

  it('aviso imediato sai uma vez; no silêncio que passa do início, não sai', async () => {
    const immediate = await book(10);
    const silent = await book(11);
    const notices = first.app.get(AppointmentNotices);
    const bookings = first.app.get(BookingRepository);
    const schedule = async (id: string, now: Date) => {
      const startsAt = new Date(now.getTime() + 30 * 60_000);
      const [row] = await first.db
        .update(appointments)
        .set({ status: 'confirmed', startsAt, endsAt: new Date(startsAt.getTime() + 3_600_000) })
        .where(eq(appointments.id, id))
        .returning();
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await bookings.transaction((tx) =>
          notices.scheduleReminders(must(row), tx, ['customer'], now),
        );
      }
    };
    // A reserva já criou os lembretes de 24h/1h; o caso mede só o aviso imediato do reagendamento.
    for (const item of [immediate, silent]) {
      const owned = await first.db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, item.customer.userId),
            eq(notifications.notificationType, 'appointment_reminder'),
          ),
        );
      const ids = owned.map((row) => row.id);
      if (ids.length > 0) {
        await first.db
          .delete(notificationDeliveries)
          .where(inArray(notificationDeliveries.notificationId, ids));
        await first.db.delete(notifications).where(inArray(notifications.id, ids));
      }
    }
    await schedule(immediate.id, new Date(at(dateIn(1), '12:00')));
    await schedule(silent.id, new Date(at(dateIn(1), '23:00')));
    expect(await reminderRows(silent.customer.userId)).toEqual([]);

    const rows = await reminderRows(immediate.customer.userId);
    expect(rows.map((row) => row.channel).sort()).toEqual(['push']);
    // O início é amanhã de verdade, então o job liberado agora ainda está dentro do prazo.
    await release(immediate.customer.userId);
    await expect
      .poll(async () => {
        const current = await reminderRows(immediate.customer.userId);
        return current.every((row) => row.status === 'sent');
      }, WAIT)
      .toBe(true);
    // A reserva também envia o aviso de confirmação; aqui conta só o push dos lembretes.
    const reminderIds = (await reminderRows(immediate.customer.userId)).map(
      (row) => row.notificationId,
    );
    const reminderPushes = sentTo(immediate.customer.token).filter((message) =>
      reminderIds.some((id) => message.idempotencyKey.startsWith(`${id}:push:`)),
    );
    expect(reminderPushes).toHaveLength(1);
  });
});

describe('pedidos de produto na fila real', () => {
  it('expira o pedido sem resposta e entrega o aviso uma única vez', async () => {
    const shop = await createShop(first, refs);
    const [category] = await first.db
      .insert(categories)
      .values({ name: 'Fila', slug: `fila-${randomUUID()}`, kind: 'product' })
      .returning();
    const [product] = await first.db
      .insert(products)
      .values({
        businessId: shop.businessId,
        categoryId: must(category).id,
        name: 'Kit',
        slug: `kit-${randomUUID()}`,
        productKind: 'preorder',
        fulfillmentMode: 'pickup',
        priceType: 'fixed',
        priceMinMinor: 1000,
        minimumLeadTimeMinutes: 60,
        status: 'published',
      })
      .returning();
    const customer = await person();
    const res = await customer.agent
      .post('/api/v1/orders')
      .set('Idempotency-Key', randomUUID())
      .send({
        businessSlug: shop.slug,
        items: [{ productId: must(product).id, quantity: 1, optionIds: [] }],
        requestedAt: `${dateIn(5)}T12:00`,
        paymentMethod: 'pix',
        notes: null,
        expectedTotalMinor: 1000,
      })
      .expect(201);
    const { id } = (res.body as { data: { id: string } }).data;
    await first.db
      .update(orders)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(orders.id, id));
    await expect
      .poll(
        async () => (await first.db.select().from(orders).where(eq(orders.id, id)))[0]?.status,
        WAIT,
      )
      .toBe('expired');
    const expiredNotices = () =>
      sentTo(customer.token).filter((message) => message.title === 'Pedido expirou sem resposta');
    await expect.poll(expiredNotices, WAIT).toHaveLength(1);
  });
});
