import { randomBytes, randomUUID } from 'node:crypto';

import type { Appointment } from '@bora-marca/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  appointments,
  notificationDeliveries,
  notifications,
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
import { at, createShop, createShopRefs, dateIn, type ShopRefs } from '../test/booking-fixtures.js';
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
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(appointments.id, id));
    await expect
      .poll(async () => {
        const [row] = await first.db.select().from(appointments).where(eq(appointments.id, id));
        return row?.status;
      }, WAIT)
      .toBe('expired');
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
});
