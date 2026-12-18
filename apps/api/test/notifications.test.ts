import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';

import {
  businesses,
  businessClaims,
  cities,
  deviceTokens,
  notificationDeliveries,
  notificationPreferences,
  notifications,
  outboxEvents,
} from '../src/database/schema/index.js';
import {
  DeliveryError,
  type MemoryPushSender,
  PUSH_SENDER,
} from '../src/modules/notifications/channels.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository.js';
import { OutboxDispatcher } from '../src/modules/notifications/outbox-dispatcher.js';
import { OutboxRepository } from '../src/modules/notifications/outbox.repository.js';
import { type Sweep, SWEEPS } from '../src/modules/notifications/sweep.js';
import { createTestDatabase } from './global-setup.js';
import { grantRoleDirect, signUpVerified, startTestApp, type TestApp } from './helpers.js';

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000);

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let push: MemoryPushSender;
let pipeline: NotificationPipeline;
let cityId: string;
let moderator: Awaited<ReturnType<typeof signUpVerified>>;
const closedRequests = new Set<string>();

beforeAll(async () => {
  // Este arquivo adianta o relógio da fila: sem isto ele expiraria pedidos de outros testes.
  // Banco próprio: o processamento de outro arquivo pegaria estes avisos, e o deste adianta o relógio.
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp(
    { DATABASE_URL: database.url },
    {
      sweeps: [],
      // O que `TASK-017`/`TASK-018` farão: conferir o pedido e a elegibilidade antes do envio.
      revalidators: [
        {
          types: ['quote_request_opportunity'],
          isStillValid: (notice) =>
            Promise.resolve(!closedRequests.has(notice.data['subject'] ?? '')),
        },
      ],
    },
  );
  push = t.app.get<MemoryPushSender>(PUSH_SENDER);
  pipeline = t.app.get(NotificationPipeline);
  const [city] = await t.db
    .insert(cities)
    .values({ name: 'Cidade dos Avisos', slug: `claims-${randomUUID()}`, status: 'active' })
    .returning({ id: cities.id });
  if (!city) throw new Error('city not created');
  cityId = city.id;
  moderator = await signUpVerified(t);
  await grantRoleDirect(t, moderator.userId, 'admin');
});
afterAll(async () => {
  await t.close();
  await database.drop();
});

async function person() {
  const account = await signUpVerified(t);
  const token = `ExponentPushToken[${randomUUID()}]`;
  const res = await account.agent
    .post('/api/v1/me/device-tokens')
    .send({ platform: 'android', token, deviceName: null });
  expect(res.status).toBe(200);
  return { ...account, token, deviceId: (res.body as { data: { id: string } }).data.id };
}

/** Reivindicação recusada pela revisão: o fato crítico que já existe hoje. */
async function rejectClaim(userId: string) {
  const [business] = await t.db
    .insert(businesses)
    .values({ cityId, slug: `aviso-${randomUUID()}`, name: 'Perfil com Aviso' })
    .returning({ id: businesses.id });
  if (!business) throw new Error('business not created');
  const [claim] = await t.db
    .insert(businessClaims)
    .values({ businessId: business.id, claimantUserId: userId, status: 'pending_manual_review' })
    .returning({ id: businessClaims.id });
  if (!claim) throw new Error('claim not created');
  const res = await moderator.agent
    .post(`/api/v1/admin/claims/${claim.id}/decision`)
    .send({ decision: 'reject', reason: 'Comprovante de outro negócio.' });
  expect(res.status).toBe(200);
  await pipeline.drain();
  return claim.id;
}

const noticesOf = (userId: string) =>
  t.db.select().from(notifications).where(eq(notifications.userId, userId));
const deliveriesOf = (notificationId: string) =>
  t.db
    .select()
    .from(notificationDeliveries)
    .where(eq(notificationDeliveries.notificationId, notificationId));
const mailsTo = (email: string) =>
  t.mailer.sent.filter((mail) => mail.to === email && mail.kind === 'notification');

describe('decisão de reivindicação', () => {
  it('avisa por push uma única vez e nunca por e-mail, mesmo reprocessando o evento', async () => {
    const user = await person();
    const claimId = await rejectClaim(user.userId);

    const [notice] = await noticesOf(user.userId);
    expect(notice).toMatchObject({
      notificationType: 'security',
      isCritical: true,
      status: 'sent',
    });
    expect(notice?.body).toContain('Cidade dos Avisos');
    expect(push.sent.filter((message) => message.token === user.token)).toHaveLength(1);
    expect(mailsTo(user.email)).toHaveLength(0);
    expect(JSON.stringify(notice?.data)).toContain(`/claims/${claimId}`);

    await t.db
      .update(outboxEvents)
      .set({ status: 'pending', availableAt: new Date(0) })
      .where(eq(outboxEvents.aggregateId, claimId));
    await Promise.all([pipeline.run(), pipeline.run()]);
    expect(await noticesOf(user.userId)).toHaveLength(1);
    expect(mailsTo(user.email)).toHaveLength(0);

    const [event] = await t.db
      .select()
      .from(outboxEvents)
      .where(eq(outboxEvents.aggregateId, claimId));
    expect(event?.status).toBe('published');

    const inbox = await user.agent.get('/api/v1/me/notifications');
    expect(inbox.body).toMatchObject({ data: [{ route: `/claims/${claimId}` }] });
    expect((await moderator.agent.get('/api/v1/me/notifications')).body).toMatchObject({
      data: [],
    });
  });

  it('retoma o evento de um processo que morreu com o lease', async () => {
    const user = await person();
    const claimId = await rejectClaim(user.userId);
    await t.db.delete(notificationDeliveries);
    await t.db.delete(notifications).where(eq(notifications.userId, user.userId));
    await t.db
      .update(outboxEvents)
      .set({ status: 'processing', lockedAt: new Date(), lockedBy: 'morto' })
      .where(eq(outboxEvents.aggregateId, claimId));

    const dispatcher = t.app.get(OutboxDispatcher);
    await dispatcher.dispatch();
    expect(await noticesOf(user.userId)).toHaveLength(0);
    await dispatcher.dispatch(later(2));
    expect(await noticesOf(user.userId)).toHaveLength(1);
    // Esvazia a fila para não interferir nos próximos casos.
    await pipeline.run(later(3));
  });

  it('repete falha transitória até o limite, permite reenvio auditado e revoga token inválido', async () => {
    const user = await person();
    for (let i = 0; i < 5; i += 1) push.failures.push(new DeliveryError('unavailable', true));
    await rejectClaim(user.userId);
    const [notice] = await noticesOf(user.userId);
    if (!notice) throw new Error('notice missing');
    const pushOf = async () =>
      (await deliveriesOf(notice.id)).find((delivery) => delivery.channel === 'push');
    expect(await pushOf()).toMatchObject({ status: 'retrying', attemptCount: 1 });
    // Aviso não vai por e-mail (ADR 0020): a caixa interna e o push são os canais.
    expect(mailsTo(user.email)).toHaveLength(0);

    for (let minutes = 30; minutes <= 120; minutes += 30) await pipeline.run(later(minutes));
    const failed = await pushOf();
    expect(failed).toMatchObject({ status: 'failed', attemptCount: 5 });
    expect((await noticesOf(user.userId))[0]?.status).toBe('failed');

    const list = await moderator.agent.get('/api/v1/admin/notification-deliveries/failed');
    expect(JSON.stringify(list.body)).not.toContain(user.email);
    const replay = () =>
      moderator.agent.post(`/api/v1/admin/notification-deliveries/${failed?.id ?? ''}/replay`);
    expect((await user.agent.get('/api/v1/admin/notification-deliveries/failed')).status).toBe(403);
    push.failures.push(new DeliveryError('invalid_token', false));
    expect((await replay()).status).toBe(200);
    await pipeline.drain();
    expect(await pushOf()).toMatchObject({ status: 'failed', lastErrorCode: 'invalid_token' });
    const [token] = await t.db
      .select()
      .from(deviceTokens)
      .where(eq(deviceTokens.id, user.deviceId));
    expect(token?.revokedAt).not.toBeNull();
    expect(JSON.stringify(token)).not.toContain(user.token);
  });
});

describe('primitives de agendamento', () => {
  const draft = (userId: string, subject: string) => ({
    userId,
    type: 'appointment_reminder' as const,
    critical: false,
    title: 'Lembrete',
    body: 'Seu horário está chegando.',
    data: { subject, route: '/' },
    cityId: null,
    deduplicationKey: subject,
  });

  it('adia pelo horário silencioso, cancela antes do envio e respeita a preferência', async () => {
    const user = await person();
    const off = { enabled: false, offsetsMinutes: [1440] };
    const saved = await user.agent.put('/api/v1/me/notification-preferences').send({
      reminders: { push: { enabled: true, offsetsMinutes: [60] }, email: off },
    });
    expect(saved.status).toBe(200);

    const repo = t.app.get(NotificationsRepository);
    const dispatcher = t.app.get(OutboxDispatcher);
    const subject = `appointment:${randomUUID()}`;
    // Amanhã às 23h em São Paulo (02h UTC do dia seguinte).
    const day = (offset: number, hour: string) =>
      new Date(
        `${new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)}T${hour}:00:00Z`,
      );
    const night = day(2, '02');
    await repo.transaction((tx) =>
      dispatcher.notify({ ...draft(user.userId, subject), scheduledFor: night }, new Date(), tx),
    );
    const [notice] = await noticesOf(user.userId);
    expect(notice?.scheduledFor.toISOString()).toBe(day(2, '11').toISOString());
    const deliveries = await deliveriesOf(notice?.id ?? '');
    expect(deliveries.map((delivery) => delivery.channel)).toEqual(['push']);

    await pipeline.run(day(2, '10'));
    expect(push.sent.filter((message) => message.token === user.token)).toHaveLength(0);

    const cancelled = await repo.transaction((tx) =>
      repo.cancelBySubject(subject, ['appointment_reminder'], tx),
    );
    expect(cancelled).toBe(1);
    await pipeline.run(day(2, '12'));
    expect(push.sent.filter((message) => message.token === user.token)).toHaveLength(0);
    expect((await noticesOf(user.userId))[0]?.status).toBe('cancelled');
  });

  it('quem desliga o canal depois de programado não recebe', async () => {
    const user = await person();
    const repo = t.app.get(NotificationsRepository);
    const dispatcher = t.app.get(OutboxDispatcher);
    const subject = `request:${randomUUID()}`;
    const noon = new Date(
      `${new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10)}T15:00:00Z`,
    );
    const type = 'quote_request_opportunity';
    await repo.transaction((tx) =>
      dispatcher.notify(
        { ...draft(user.userId, subject), type, scheduledFor: noon },
        new Date(),
        tx,
      ),
    );
    await t.db
      .insert(notificationPreferences)
      .values({ userId: user.userId, notificationType: type, channel: 'push', enabled: false });
    await pipeline.run(new Date(noon.getTime() + 60_000));

    expect(push.sent.filter((message) => message.token === user.token)).toHaveLength(0);
    expect(mailsTo(user.email)).toHaveLength(0);
    const [notice] = await noticesOf(user.userId);
    const deliveries = await deliveriesOf(notice?.id ?? '');
    expect(Object.fromEntries(deliveries.map((item) => [item.channel, item.status]))).toEqual({
      push: 'suppressed',
    });
  });

  it('sem aparelho com push, o aviso fica só na caixa interna e nada sai por e-mail', async () => {
    const user = await person();
    await t.db.delete(deviceTokens).where(eq(deviceTokens.userId, user.userId));
    await rejectClaim(user.userId);
    const [notice] = await noticesOf(user.userId);
    expect(notice).toBeDefined();
    expect(await deliveriesOf(notice?.id ?? '')).toHaveLength(0);
    expect(mailsTo(user.email)).toHaveLength(0);
    const inbox = await user.agent.get('/api/v1/me/notifications');
    expect(JSON.stringify(inbox.body)).toContain(notice?.title ?? '');
  });

  it('o fato só é publicado se a mudança de domínio também for', async () => {
    const user = await person();
    const outbox = t.app.get(OutboxRepository);
    const append = outbox.append.bind(outbox);
    // O evento chega a ser inserido e a transação falha logo depois.
    const spy = vi.spyOn(outbox, 'append').mockImplementationOnce(async (event, tx) => {
      await append(event, tx);
      throw new Error('falha depois de gravar');
    });
    const [business] = await t.db
      .insert(businesses)
      .values({ cityId, slug: `aviso-${randomUUID()}`, name: 'Perfil Atômico' })
      .returning({ id: businesses.id });
    const [claim] = await t.db
      .insert(businessClaims)
      .values({
        businessId: business?.id ?? '',
        claimantUserId: user.userId,
        status: 'pending_manual_review',
      })
      .returning({ id: businessClaims.id });
    const res = await moderator.agent
      .post(`/api/v1/admin/claims/${claim?.id ?? ''}/decision`)
      .send({ decision: 'reject', reason: 'Comprovante de outro negócio.' });
    expect(res.status).toBe(500);
    spy.mockRestore();
    const [after] = await t.db
      .select()
      .from(businessClaims)
      .where(eq(businessClaims.id, claim?.id ?? ''));
    expect(after?.status).toBe('pending_manual_review');
    expect(
      await t.db
        .select()
        .from(outboxEvents)
        .where(eq(outboxEvents.aggregateId, claim?.id ?? '')),
    ).toEqual([]);
  });

  it('envia na mesma rodada o que uma tarefa de tempo lenta deixou na outbox', async () => {
    const user = await person();
    const outbox = t.app.get(OutboxRepository);
    const sweeps = t.app.get<Sweep[]>(SWEEPS);
    const claimId = randomUUID();
    // A tarefa demora: o fato nasce depois da hora com que a rodada começou.
    sweeps.push({
      run: async () => {
        await new Promise((resolve) => setTimeout(resolve, 25));
        await t.app.get(NotificationsRepository).transaction((tx) =>
          outbox.append(
            {
              type: 'claim.rejected',
              recipientUserId: user.userId,
              cityId,
              claimId,
              businessName: 'Perfil Lento',
              version: 1,
            },
            tx,
          ),
        );
      },
    });
    try {
      await pipeline.run();
    } finally {
      sweeps.pop();
    }
    const [notice] = await noticesOf(user.userId);
    expect(notice?.status).toBe('sent');
  });

  it('só o dono revoga o aparelho', async () => {
    const user = await person();
    const other = await signUpVerified(t);
    const path = `/api/v1/me/device-tokens/${user.deviceId}`;
    expect((await other.agent.delete(path)).status).toBe(404);
    expect((await user.agent.delete(path)).status).toBe(200);
  });
});

describe('oportunidade de orçamento', () => {
  // Meio-dia de depois de amanhã em São Paulo, fora do horário silencioso.
  const release = () =>
    new Date(`${new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10)}T15:00:00Z`);

  async function publish(userId: string, subject: string, at: Date) {
    const repo = t.app.get(NotificationsRepository);
    const dispatcher = t.app.get(OutboxDispatcher);
    await repo.transaction((tx) =>
      dispatcher.notify(
        {
          userId,
          type: 'quote_request_opportunity',
          critical: false,
          title: 'Novo pedido de orçamento',
          body: 'Há um pedido na sua área.',
          data: { subject, route: '/' },
          cityId: null,
          deduplicationKey: `${subject}|${userId}`,
          scheduledFor: at,
        },
        new Date(),
        tx,
      ),
    );
  }

  it('espera a liberação, não duplica e continua na caixa se o envio falhar', async () => {
    const user = await person();
    const subject = `request:${randomUUID()}`;
    const at = release();
    await publish(user.userId, subject, at);
    await publish(user.userId, subject, at);
    expect(await noticesOf(user.userId)).toHaveLength(1);

    await pipeline.run(new Date(at.getTime() - 60_000));
    expect(push.sent.filter((message) => message.token === user.token)).toHaveLength(0);

    push.failures.push(new DeliveryError('rejected', false));
    await pipeline.run(new Date(at.getTime() + 60_000));
    const [notice] = await noticesOf(user.userId);
    const deliveries = await deliveriesOf(notice?.id ?? '');
    expect(deliveries.find((item) => item.channel === 'push')?.status).toBe('failed');
    // Antes da liberação a caixa não antecipa o pedido; depois dela o aviso está lá mesmo sem o push.
    const early = await user.agent.get('/api/v1/me/notifications');
    expect(early.body).toMatchObject({ data: [] });
    const inbox = await t.app
      .get(NotificationsRepository)
      .inbox(user.userId, new Date(at.getTime() + 60_000), 10, null);
    expect(inbox.map((item) => item.title)).toEqual(['Novo pedido de orçamento']);
  });

  it('pedido que deixou de valer não é enviado', async () => {
    const user = await person();
    const subject = `request:${randomUUID()}`;
    const at = release();
    await publish(user.userId, subject, at);
    closedRequests.add(subject);
    await pipeline.run(new Date(at.getTime() + 60_000));
    expect(push.sent.filter((message) => message.token === user.token)).toHaveLength(0);
    const [notice] = await noticesOf(user.userId);
    const deliveries = await deliveriesOf(notice?.id ?? '');
    expect(deliveries.map((item) => item.status)).toEqual(deliveries.map(() => 'suppressed'));
  });
});

describe('atalho de WhatsApp', () => {
  it('exige sessão e responsável, e leva só o identificador público', async () => {
    const slug = `contato-${randomUUID()}`;
    await t.db.insert(businesses).values({
      cityId,
      slug,
      name: 'Perfil com Contato',
      claimState: 'claimed',
      moderationStatus: 'approved',
      phoneE164: '+5519900000001',
      email: 'privado@empresa.test',
    });
    const user = await signUpVerified(t);
    const path = `/api/v1/profiles/${slug}/whatsapp`;
    expect((await request(t.app.getHttpServer()).get(path)).status).toBe(401);
    const res = await user.agent.get(path);
    const { url } = (res.body as { data: { url: string } }).data;
    expect(url.startsWith('https://wa.me/5519900000001?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain(slug);
    expect(url).not.toContain('privado');

    await t.db.update(businesses).set({ claimState: 'unclaimed' }).where(eq(businesses.slug, slug));
    expect((await user.agent.get(path)).status).toBe(404);
  });
});
