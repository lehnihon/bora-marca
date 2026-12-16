import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMedia,
  businessMembers,
  mediaAssets,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let owner: Agent;
let businessId: string;

const url = () => `/api/v1/businesses/${businessId}/logo`;

interface Intent {
  data: { media: { id: string }; upload: { url: string; headers: Record<string, string> } };
}

/** Envia uma imagem pelo caminho real e espera o processamento. */
async function upload(agent: Agent = owner): Promise<string> {
  const image = await sharp({
    create: { width: 400, height: 400, channels: 3, background: '#2a5bd7' },
  })
    .png()
    .toBuffer();
  const res = await agent.post('/api/v1/media/uploads').send({
    purpose: 'business_logo',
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

const logoOf = async () => {
  const res = await owner.get('/api/v1/cities/socorro/businesses?category=eletrica');
  const items = (res.body as { data: { slug: string; logoUrl: string | null }[] }).data;
  return items.find((item) => item.slug === 'eletrica-exemplo-central')?.logoUrl;
};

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

describe('logo do negócio', () => {
  it('quem não administra não envia nem troca', async () => {
    const stranger = (await signUpVerified(t)).agent;
    const res = await stranger.post('/api/v1/media/uploads').send({
      purpose: 'business_logo',
      contextId: businessId,
      contentType: 'image/png',
      byteSize: 100,
    });
    expect(res.status).toBe(404);
    expect((await stranger.get(url())).status).toBe(404);
    expect((await stranger.delete(url())).status).toBe(404);
  });

  it('aparece na busca; trocar apaga a anterior e existe só uma', async () => {
    expect(await logoOf()).toBeNull();
    const first = await upload();
    expect((await owner.put(url()).send({ mediaId: first })).status).toBe(200);
    // A chave vai dentro do token; o que se vê é a URL assinada, que serve a imagem.
    const signed = new URL((await logoOf()) ?? '');
    const served = await request(t.app.getHttpServer()).get(`${signed.pathname}${signed.search}`);
    expect([served.status, served.headers['content-type']]).toEqual([200, 'image/webp']);

    const second = await upload();
    await owner.put(url()).send({ mediaId: second }).expect(200);
    const links = await t.db
      .select()
      .from(businessMedia)
      .where(eq(businessMedia.businessId, businessId));
    expect(links.map((link) => link.mediaId)).toEqual([second]);
    const [old] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, first));
    expect(old?.status).toBe('deleted');

    await owner.delete(url()).expect(200);
    expect(await logoOf()).toBeNull();
  });

  it('recusa mídia que não é uma logo pronta deste negócio', async () => {
    const res = await owner.put(url()).send({ mediaId: businessId });
    expect(res.status).toBe(422);
  });
});
