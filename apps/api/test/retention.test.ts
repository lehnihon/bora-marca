import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  auditLogs,
  businesses,
  businessClaims,
  claimVerifications,
  cities,
  deviceTokens,
  mediaAssets,
  notificationDeliveries,
  notifications,
  outboxEvents,
  categories,
  serviceRequestAttachments,
  serviceRequests,
} from '../src/database/schema/index.js';
import {
  OBJECT_STORAGE,
  type ObjectStoragePort,
} from '../src/modules/media/storage/object-storage.port.js';
import { RetentionService } from '../src/modules/retention/retention.service.js';
import { createTestDatabase } from './global-setup.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let cityId: string;
let userId: string;

// Banco próprio: a purga com relógio real não pode encostar nos dados de outros arquivos.
beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  userId = (await signUpVerified(t)).userId;
  const [city] = await t.db
    .insert(cities)
    .values({ name: 'Cidade da Purga', slug: `purga-${randomUUID()}`, status: 'active' })
    .returning({ id: cities.id });
  cityId = city?.id ?? '';
});
afterAll(async () => {
  await t.close();
  await database.drop();
});

async function claim(decidedAt: Date) {
  const [business] = await t.db
    .insert(businesses)
    .values({ cityId, slug: `purga-${randomUUID()}`, name: 'Perfil Antigo' })
    .returning({ id: businesses.id });
  const [row] = await t.db
    .insert(businessClaims)
    .values({
      businessId: business?.id ?? '',
      claimantUserId: userId,
      status: 'rejected',
      decidedAt,
      decisionReason: 'Comprovante de outro negócio.',
    })
    .returning({ id: businessClaims.id });
  return row?.id ?? '';
}

async function evidence(claimId: string) {
  const key = `private/media/${randomUUID()}`;
  await t.app
    .get<ObjectStoragePort>(OBJECT_STORAGE)
    .write(key, Buffer.from('pdf'), 'application/pdf');
  const [media] = await t.db
    .insert(mediaAssets)
    .values({
      ownerUserId: userId,
      purpose: 'claim_evidence',
      mediaKind: 'document',
      storageProvider: 'local',
      storageKey: key,
      mimeType: 'application/pdf',
      status: 'processing',
      uploadExpiresAt: ago(1),
    })
    .returning({ id: mediaAssets.id });
  await t.db.insert(claimVerifications).values({
    claimId,
    method: 'manual_evidence',
    manualDocumentNumberCiphertext: 'cifrado',
    manualDocumentNumberHash: 'resumo',
    manualEvidenceMediaId: media?.id ?? '',
  });
  return { key, mediaId: media?.id ?? '' };
}

const verificationsOf = (claimId: string) =>
  t.db.select().from(claimVerifications).where(eq(claimVerifications.claimId, claimId));

describe('purga por prazo', () => {
  it('apaga comprovante após 180 dias e código após 30, deixando a decisão', async () => {
    const [old, recent] = [await claim(ago(181)), await claim(ago(179))];
    const gone = await evidence(old);
    const kept = await evidence(recent);
    const codes = await claim(ago(40));
    await t.db.insert(claimVerifications).values({
      claimId: codes,
      method: 'otp',
      channel: 'whatsapp',
      destinationMasked: '+55•••01',
      destinationHash: 'h',
      otpHash: 'o',
      expiresAt: ago(40),
      status: 'expired',
    });

    const service = t.app.get(RetentionService);
    await service.purge(new Date());
    await service.purge(new Date());

    const storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
    expect(await verificationsOf(old)).toEqual([]);
    expect(await verificationsOf(codes)).toEqual([]);
    expect(await storage.head(gone.key)).toBeNull();
    const [media] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, gone.mediaId));
    expect(media).toMatchObject({ status: 'deleted' });
    expect(await verificationsOf(recent)).toHaveLength(1);
    expect(await storage.head(kept.key)).not.toBeNull();
    const [decision] = await t.db.select().from(businessClaims).where(eq(businessClaims.id, old));
    expect(decision?.decisionReason).toBe('Comprovante de outro negócio.');
    const actions = await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, old));
    expect(actions.map((item) => item.action)).toEqual(['claim_evidence_purged']);
  });

  it('apaga avisos com mais de 90 dias, outbox publicado e token revogado há 30', async () => {
    const [token] = await t.db
      .insert(deviceTokens)
      .values({
        userId,
        platform: 'android',
        providerKey: 'memory',
        tokenHash: randomUUID(),
        tokenCiphertext: 'c',
        revokedAt: ago(31),
      })
      .returning({ id: deviceTokens.id });
    const notice = async (age: number, status: 'sent' | 'pending') => {
      const [row] = await t.db
        .insert(notifications)
        .values({
          userId,
          notificationType: 'security',
          isCritical: true,
          title: 'Aviso',
          body: 'Texto',
          data: {},
          deduplicationKey: randomUUID(),
          scheduledFor: ago(age),
          createdAt: ago(age),
        })
        .returning({ id: notifications.id });
      await t.db.insert(notificationDeliveries).values({
        notificationId: row?.id ?? '',
        channel: 'email',
        providerKey: 'mail',
        idempotencyKey: randomUUID(),
        status,
        maxAttempts: 5,
        nextAttemptAt: ago(age),
        destinationCiphertext: 'c',
        destinationMasked: 'a•••@b.test',
      });
      return row?.id ?? '';
    };
    const old = await notice(91, 'sent');
    const recent = await notice(89, 'sent');
    const unsent = await notice(91, 'pending');
    await t.db.insert(outboxEvents).values({
      eventType: 'claim.rejected',
      aggregateType: 'business_claim',
      aggregateId: randomUUID(),
      payload: {},
      idempotencyKey: randomUUID(),
      status: 'published',
      publishedAt: ago(31),
    });

    await t.app.get(RetentionService).purge(new Date());

    const left = (await t.db.select().from(notifications)).map((row) => row.id);
    expect(left).not.toContain(old);
    expect(left).toEqual(expect.arrayContaining([recent, unsent]));
    expect(
      await t.db
        .select()
        .from(deviceTokens)
        .where(eq(deviceTokens.id, token?.id ?? '')),
    ).toEqual([]);
    expect(await t.db.select().from(outboxEvents)).toEqual([]);
  });

  it('apaga o arquivo de um upload que venceu sem ser concluído', async () => {
    const storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
    const key = `private/uploads/${randomUUID()}`;
    await storage.write(key, Buffer.from('bruto'), 'image/jpeg');
    const [media] = await t.db
      .insert(mediaAssets)
      .values({
        ownerUserId: userId,
        purpose: 'claim_evidence',
        mediaKind: 'document',
        storageProvider: 'local',
        storageKey: key,
        uploadExpiresAt: ago(1),
      })
      .returning({ id: mediaAssets.id });

    await t.app.get(RetentionService).purge(new Date());

    expect(await storage.head(key)).toBeNull();
    const [after] = await t.db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.id, media?.id ?? ''));
    expect(after?.status).toBe('deleted');
  });

  it('apaga fotos de pedido encerrado há 90 dias, menos com contestação em aberto', async () => {
    const [category] = await t.db
      .insert(categories)
      .values({ kind: 'service', name: 'Purga', slug: `purga-${randomUUID()}` })
      .returning({ id: categories.id });
    const storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
    const photo = async (closedDays: number, disputed = false) => {
      const [request] = await t.db
        .insert(serviceRequests)
        .values({
          cityId,
          customerUserId: userId,
          requestMode: 'open_category',
          categoryId: category?.id ?? '',
          description: 'Trocar tomadas.',
          urgency: 'standard',
          contextType: 'general',
          preferredTimezone: 'America/Sao_Paulo',
          status: 'cancelled',
          expiresAt: ago(closedDays),
          updatedAt: ago(closedDays),
          ...(disputed ? { disputeOpenedAt: ago(closedDays) } : {}),
          categoryNameSnapshot: 'Purga',
          customerNameSnapshot: 'Cliente',
          idempotencyKey: randomUUID(),
        })
        .returning({ id: serviceRequests.id });
      const key = `private/media/${randomUUID()}`;
      await storage.write(key, Buffer.from('img'), 'image/webp');
      const [media] = await t.db
        .insert(mediaAssets)
        .values({
          ownerUserId: userId,
          purpose: 'request_attachment',
          mediaKind: 'image',
          storageProvider: 'local',
          storageKey: key,
          mimeType: 'image/webp',
          status: 'processing',
          uploadExpiresAt: ago(1),
        })
        .returning({ id: mediaAssets.id });
      await t.db.insert(serviceRequestAttachments).values({
        serviceRequestId: request?.id ?? '',
        mediaId: media?.id ?? '',
        uploadedByUserId: userId,
      });
      return { key, requestId: request?.id ?? '', mediaId: media?.id ?? '' };
    };
    const old = await photo(91);
    const recent = await photo(89);
    const disputed = await photo(91, true);

    await t.app.get(RetentionService).purge(new Date());
    await t.app.get(RetentionService).purge(new Date());

    const links = (await t.db.select().from(serviceRequestAttachments)).map((row) => row.mediaId);
    expect(links.sort()).toEqual([recent.mediaId, disputed.mediaId].sort());
    expect(await storage.head(old.key)).toBeNull();
    expect(await storage.head(recent.key)).not.toBeNull();
    expect(await storage.head(disputed.key)).not.toBeNull();
    const [media] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, old.mediaId));
    expect(media?.status).toBe('deleted');
    const actions = await t.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.targetId, old.requestId));
    expect(actions.map((item) => item.action)).toEqual(['request_attachment_purged']);
  });

  it('apaga foto e comprovante enviados há mais de um dia e nunca usados', async () => {
    const storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
    const upload = async (purpose: 'request_attachment' | 'claim_evidence', days: number) => {
      const key = `private/media/${randomUUID()}`;
      await storage.write(key, Buffer.from('arquivo'), 'image/webp');
      const [media] = await t.db
        .insert(mediaAssets)
        .values({
          ownerUserId: userId,
          purpose,
          mediaKind: 'image',
          storageProvider: 'local',
          storageKey: key,
          mimeType: 'image/webp',
          status: 'processing',
          uploadExpiresAt: ago(days),
          createdAt: ago(days),
        })
        .returning({ id: mediaAssets.id });
      await t.db
        .update(mediaAssets)
        .set({ status: 'failed' })
        .where(eq(mediaAssets.id, media?.id ?? ''));
      return { key, id: media?.id ?? '' };
    };
    const photo = await upload('request_attachment', 2);
    const document = await upload('claim_evidence', 2);
    const fresh = await upload('request_attachment', 0);

    await t.app.get(RetentionService).purge(new Date());

    expect(await storage.head(photo.key)).toBeNull();
    expect(await storage.head(document.key)).toBeNull();
    expect(await storage.head(fresh.key)).not.toBeNull();
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, photo.id));
    expect(row?.status).toBe('deleted');
  });
});
