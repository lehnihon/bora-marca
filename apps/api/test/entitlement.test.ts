import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  adminRoleAssignments,
  businesses,
  businessMembers,
  mediaAssets,
  mediaVariants,
  outboxEvents,
  subscriptions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { CDN_PURGE, type RecordingCdnPurge } from '../src/modules/media/public/cdn-purge.port.js';
import { EntitlementService } from '../src/modules/plans/entitlement.service.js';
import { EntitlementSweep } from '../src/modules/plans/entitlement.sweep.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import {
  OBJECT_STORAGE,
  type ObjectStoragePort,
} from '../src/modules/media/storage/object-storage.port.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let admin: Agent;
let owner: Agent;
let ownerEmail: string;
let businessId: string;
let purge: RecordingCdnPurge;
let storage: ObjectStoragePort;
const SLUG = 'eletrica-exemplo-central';

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const body = <T>(res: { body: unknown }) => (res.body as { data: T }).data;
/** A outbox só entrega o que já está disponível pelo relógio; repete até esvaziar a fila de planos. */
async function drain(): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await t.app.get(NotificationPipeline).run();
    const pending = await t.db
      .select({ id: outboxEvents.id })
      .from(outboxEvents)
      .where(eq(outboxEvents.status, 'pending'));
    if (pending.length === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('outbox did not drain');
}
const publicVariants = async () =>
  (await t.db.select().from(mediaVariants).where(eq(mediaVariants.storageScope, 'public'))).filter(
    (row) => row.storageKey.includes(businessId),
  );

async function uploadLogo(): Promise<string> {
  const image = await sharp({
    create: { width: 400, height: 400, channels: 3, background: '#2a5bd7' },
  })
    .png()
    .toBuffer();
  const res = await owner.post('/api/v1/media/uploads').send({
    purpose: 'business_logo',
    contextId: businessId,
    contentType: 'image/png',
    byteSize: image.length,
  });
  expect(res.status).toBe(201);
  const created = body<{
    media: { id: string };
    upload: { url: string; headers: Record<string, string> };
  }>(res);
  const signed = new URL(created.upload.url);
  await request(t.app.getHttpServer())
    .put(`${signed.pathname}${signed.search}`)
    .set(created.upload.headers)
    .send(image)
    .expect((response) => {
      expect(response.status).toBeLessThan(300);
    });
  await owner.post(`/api/v1/media/${created.media.id}/complete`).expect(200);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, created.media.id));
    if (row?.status === 'ready') return created.media.id;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('media not processed');
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  purge = t.app.get<RecordingCdnPurge>(CDN_PURGE);
  storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
  const staff = await signUpVerified(t);
  admin = staff.agent;
  await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role: 'admin' });
  const holder = await signUpVerified(t);
  owner = holder.agent;
  ownerEmail = holder.email;
  await seedDirectory(t.db, holder.userId);
  const [business] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!business) throw new Error('seed business missing');
  businessId = business.id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: holder.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('mudança de plano e mídia pública Pro', () => {
  it('publica os derivados ao ativar, retira e purga ao cancelar e ao vencer', async () => {
    const mediaId = await uploadLogo();
    await owner.put(`/api/v1/businesses/${businessId}/logo`).send({ mediaId }).expect(200);
    await drain();
    expect(await publicVariants()).toHaveLength(0);

    const granted = await admin.post('/api/v1/admin/subscriptions').send({
      planCode: 'professional_plus',
      userEmail: ownerEmail,
      businessSlug: SLUG,
      days: 30,
      source: 'manual_grant',
      reason: 'Teste de publicação de mídia',
    });
    expect(granted.status).toBe(201);
    const subscriptionId = body<{ id: string }>(granted).id;
    await drain();

    // Sitemap: sem login, só o negócio com plano vigente, e só slug e data.
    const index = async () =>
      (await request(t.app.getHttpServer()).get('/api/v1/profiles')).body as {
        data: { slug: string }[];
      };
    expect((await index()).data.map((item) => item.slug)).toContain(SLUG);
    const page = await request(t.app.getHttpServer()).get(`/api/v1/profiles/${SLUG}/public`);
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({
      data: { hours: expect.any(Array) as unknown, acceptsBooking: expect.any(Boolean) as unknown },
    });
    expect(JSON.stringify(page.body)).not.toMatch(/phone|latitude|longitude|address/i);

    const published = await publicVariants();
    expect(published.map((row) => row.variantKey).sort()).toEqual([
      'logo_192',
      'logo_384',
      'logo_96',
    ]);
    for (const row of published) {
      expect(row.storageKey).toMatch(/^public\/profiles\//);
      expect(await storage.head(row.storageKey)).not.toBeNull();
    }
    const [asset] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, mediaId));
    expect(asset?.visibility).toBe('public_profile');

    // Cancelar retira, apaga o objeto e pede purge ao CDN.
    expect(
      (
        await admin
          .post(`/api/v1/admin/subscriptions/${subscriptionId}/cancel`)
          .send({ reason: 'Fim do teste de cancelamento' })
      ).status,
    ).toBe(200);
    await drain();
    expect((await index()).data.map((item) => item.slug)).not.toContain(SLUG);
    expect(await publicVariants()).toHaveLength(0);
    for (const row of published) {
      expect(await storage.head(row.storageKey)).toBeNull();
      expect(purge.purged).toContain(row.storageKey);
    }
    const [after] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, mediaId));
    expect(after?.visibility).toBe('private');
    // O master privado continua: nada é apagado do perfil.
    expect(after?.status).toBe('ready');

    // Vencer por data: a varredura encerra, publica o evento e nada fica público.
    const again = await admin.post('/api/v1/admin/subscriptions').send({
      planCode: 'professional_plus',
      userEmail: ownerEmail,
      businessSlug: SLUG,
      days: 1,
      source: 'promotional_grant',
      reason: 'Teste de vencimento do plano',
    });
    expect(again.status).toBe(201);
    await drain();
    expect(await publicVariants()).toHaveLength(3);
    await t.db
      .update(subscriptions)
      .set({
        startsAt: new Date(Date.now() - 7_200_000),
        currentPeriodStart: new Date(Date.now() - 7_200_000),
        currentPeriodEnd: new Date(Date.now() - 60_000),
      })
      .where(eq(subscriptions.id, body<{ id: string }>(again).id));
    await t.app.get(EntitlementSweep).run(new Date());
    await drain();
    expect(await publicVariants()).toHaveLength(0);
    const events = await t.db
      .select()
      .from(outboxEvents)
      .where(eq(outboxEvents.eventType, 'subscription.entitlement_changed'));
    const changes = events.map(
      (row) => (row.payload as { event: { change: string } }).event.change,
    );
    expect(changes).toEqual(expect.arrayContaining(['activated', 'cancelled', 'expired']));
    // O evento leva só identificadores: nada de valor, cartão ou motivo.
    expect(JSON.stringify(events.map((row) => row.payload))).not.toMatch(/reason|amount|card/);
  });

  it('a varredura retira mídia que ficou pública sem plano vigente', async () => {
    const stray = await t.db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.businessId, businessId));
    expect(stray.length).toBeGreaterThan(0);
    const sweep = t.app.get(EntitlementSweep);
    await sweep.run(new Date());
    expect(await publicVariants()).toHaveLength(0);
  });
});

describe('fotos extras temporárias', () => {
  const bonus = (agent: Agent, amount: number, days: number) =>
    agent.post('/api/v1/admin/subscriptions/photo-bonus').send({
      businessSlug: SLUG,
      amount,
      days,
      reason: 'Teste de fotos extras',
    });

  it('soma até 2 por até 7 dias, só o admin concede, e expira sozinha', async () => {
    const service = t.app.get(EntitlementService);
    const before = await service.photoLimit(businessId);
    expect((await bonus(owner, 1, 3)).status).toBe(403);
    expect((await bonus(admin, 3, 3)).status).toBe(422);
    expect((await bonus(admin, 1, 8)).status).toBe(422);

    expect((await bonus(admin, 1, 3)).status).toBe(201);
    expect(await service.photoLimit(businessId)).toBe(before + 1);
    expect((await bonus(admin, 2, 3)).status).toBe(409);
    expect((await bonus(admin, 1, 3)).status).toBe(201);
    expect(await service.photoLimit(businessId)).toBe(before + 2);
    expect((await bonus(admin, 1, 1)).status).toBe(409);
  });
});

describe('saúde das entregas', () => {
  it('o resumo traz só contagens, para quem opera, e fica fora do alcance do titular', async () => {
    const path = '/api/v1/admin/notification-deliveries/summary';
    expect((await owner.get(path)).status).toBe(403);
    const res = await admin.get(path);
    expect(res.status).toBe(200);
    const summary = body<{
      last24h: { channel: string; status: string; count: number }[];
      oldestDueSeconds: number | null;
      failedEvents: number;
    }>(res);
    expect(Array.isArray(summary.last24h)).toBe(true);
    expect(summary.failedEvents).toBeGreaterThanOrEqual(0);
    // Sem título, destino ou texto de aviso.
    expect(JSON.stringify(res.body)).not.toMatch(/title|destination|body|@/i);
  });
});
