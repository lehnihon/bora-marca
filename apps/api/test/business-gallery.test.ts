import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMedia,
  businessMembers,
  mediaAssets,
  plans,
  subscriptions,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let owner: Agent;
let businessId: string;

const url = () => `/api/v1/businesses/${businessId}/gallery`;

interface Intent {
  data: { media: { id: string }; upload: { url: string; headers: Record<string, string> } };
}

/** Envia uma imagem pelo caminho real e espera o processamento. */
async function upload(
  purpose: 'business_cover' | 'business_gallery' = 'business_gallery',
  agent: Agent = owner,
): Promise<string> {
  const image = await sharp({
    create: { width: 400, height: 400, channels: 3, background: '#2a5bd7' },
  })
    .png()
    .toBuffer();
  const res = await agent.post('/api/v1/media/uploads').send({
    purpose,
    contextId: businessId,
    contentType: 'image/png',
    byteSize: image.length,
  });
  expect(res.status).toBe(201);
  const { media, upload: target } = (res.body as Intent).data;
  const signed = new URL(target.url);
  await request(t.app.getHttpServer())
    .put(`${signed.pathname}${signed.search}`)
    .set(target.headers)
    .send(image)
    .expect((response) => {
      expect(response.status).toBeLessThan(300);
    });
  await agent.post(`/api/v1/media/${media.id}/complete`).expect(200);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, media.id));
    if (row?.status === 'ready') return media.id;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('media not processed');
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const person = await signUpVerified(t);
  owner = person.agent;
  await seedDirectory(t.db, person.userId);
  const [business] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  if (!business) throw new Error('seed business missing');
  businessId = business.id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: person.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('capa e galeria do negócio', () => {
  it('quem não administra recebe 404', async () => {
    const stranger = (await signUpVerified(t)).agent;
    expect((await stranger.get(url())).status).toBe(404);
    expect((await stranger.post(url()).send({ mediaId: businessId, role: 'gallery' })).status).toBe(
      404,
    );
  });

  it('a capa substitui a anterior e apaga o arquivo antigo', async () => {
    const first = await upload('business_cover');
    await owner.post(url()).send({ mediaId: first, role: 'cover' }).expect(201);
    const second = await upload('business_cover');
    const res = await owner.post(url()).send({ mediaId: second, role: 'cover' }).expect(201);
    const body = res.body as { data: { items: { mediaId: string; role: string }[] } };
    expect(body.data.items).toEqual([expect.objectContaining({ mediaId: second, role: 'cover' })]);
    const [old] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, first));
    expect(old?.status).toBe('deleted');
  });

  it('recusa mídia de outra finalidade ou que não é do negócio', async () => {
    const photo = await upload('business_gallery');
    expect((await owner.post(url()).send({ mediaId: photo, role: 'cover' })).status).toBe(422);
    expect((await owner.post(url()).send({ mediaId: businessId, role: 'gallery' })).status).toBe(
      422,
    );
  });

  it('respeita a cota do plano e libera vaga ao remover', async () => {
    const state = await owner.get(url());
    const { used, limit } = (state.body as { data: { used: number; limit: number } }).data;
    expect(limit).toBe(5);
    const added: string[] = [];
    for (let slot = used; slot < limit; slot += 1) {
      const id = await upload();
      await owner.post(url()).send({ mediaId: id, role: 'gallery' }).expect(201);
      added.push(id);
    }
    const extra = await upload();
    const refused = await owner.post(url()).send({ mediaId: extra, role: 'gallery' });
    expect(refused.status).toBe(409);
    await owner.delete(`${url()}/${added[0] ?? ''}`).expect(200);
    await owner.post(url()).send({ mediaId: extra, role: 'gallery' }).expect(201);
    expect((await owner.delete(`${url()}/${added[0] ?? ''}`)).status).toBe(404);
  });

  it('o plano profissional sobe a cota para 30 e, ao acabar, as fotos que passam de 5 ficam', async () => {
    const before = (await owner.get(url())).body as { data: { used: number; limit: number } };
    const [plan] = await t.db.select().from(plans).where(eq(plans.code, 'professional_plus'));
    const [member] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, businessId));
    if (!plan || !member) throw new Error('fixtures missing');
    const now = new Date();
    const [subscription] = await t.db
      .insert(subscriptions)
      .values({
        userId: member.userId,
        planId: plan.id,
        audience: 'professional',
        businessId,
        status: 'comped',
        source: 'manual_grant',
        startsAt: now,
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 86_400_000),
      })
      .returning();
    expect(((await owner.get(url())).body as { data: { limit: number } }).data.limit).toBe(30);
    const extra = await upload();
    await owner.post(url()).send({ mediaId: extra, role: 'gallery' }).expect(201);
    const over = (await owner.get(url())).body as { data: { used: number } };
    expect(over.data.used).toBe(before.data.used + 1);

    await t.db
      .update(subscriptions)
      .set({ status: 'cancelled' })
      .where(eq(subscriptions.id, subscription?.id ?? ''));
    const after = (await owner.get(url())).body as { data: { used: number; limit: number } };
    expect(after.data.limit).toBe(5);
    // Nada é apagado; só não entra foto nova enquanto estiver acima da cota.
    expect(after.data.used).toBe(over.data.used);
    const another = await upload();
    expect((await owner.post(url()).send({ mediaId: another, role: 'gallery' })).status).toBe(409);
    // Voltar à cota libera a vaga de novo.
    await owner.delete(`${url()}/${extra}`).expect(200);
  });

  it('dois envios para a última vaga: só um entra', async () => {
    const current = (await owner.get(url())).body as { data: { items: { mediaId: string }[] } };
    await owner.delete(`${url()}/${current.data.items[1]?.mediaId ?? ''}`).expect(200);
    const [a, b] = [await upload(), await upload()];
    const results = await Promise.all([
      owner.post(url()).send({ mediaId: a, role: 'gallery' }),
      owner.post(url()).send({ mediaId: b, role: 'gallery' }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    const links = await t.db
      .select()
      .from(businessMedia)
      .where(eq(businessMedia.businessId, businessId));
    expect(links.length).toBe(5);
  });
});
