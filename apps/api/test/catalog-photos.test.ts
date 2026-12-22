import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  catalogMedia,
  cities,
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
let stranger: Agent;
let mine: string;
let theirs: string;
let serviceId: string;

const service = {
  name: 'Instalação de tomada',
  description: null,
  categorySlug: 'eletrica',
  bookingMode: 'scheduled',
  fulfillmentMode: 'at_customer',
  priceType: 'on_request',
  priceMinMinor: null,
  priceMaxMinor: null,
  priceNote: null,
  durationMinutes: 60,
  status: 'published',
};
const photos = (business: string, item: string) =>
  `/api/v1/businesses/${business}/services/${item}/photos`;

async function upload(
  agent: Agent,
  business: string,
  purpose:
    'service_photo' | 'business_logo' | 'business_cover' | 'business_gallery' = 'service_photo',
): Promise<string> {
  const image = await sharp({
    create: { width: 300, height: 300, channels: 3, background: '#e07a1f' },
  })
    .png()
    .toBuffer();
  const res = await agent.post('/api/v1/media/uploads').send({
    purpose,
    contextId: business,
    contentType: 'image/png',
    byteSize: image.length,
  });
  expect(res.status).toBe(201);
  const created = (
    res.body as {
      data: { media: { id: string }; upload: { url: string; headers: Record<string, string> } };
    }
  ).data;
  const signed = new URL(created.upload.url);
  await request(t.app.getHttpServer())
    .put(`${signed.pathname}${signed.search}`)
    .set(created.upload.headers)
    .send(image)
    .expect((response) => {
      expect(response.status).toBeLessThan(300);
    });
  await agent.post(`/api/v1/media/${created.media.id}/complete`).expect(200);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, created.media.id));
    if (row?.status === 'ready') return created.media.id;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('media not processed');
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp(
    { DATABASE_URL: database.url, MEDIA_CDN_BASE_URL: 'https://cdn.exemplo.test' },
    { sweeps: [] },
  );
  const person = await signUpVerified(t);
  owner = person.agent;
  stranger = (await signUpVerified(t)).agent;
  await seedDirectory(t.db, person.userId);
  const [city] = await t.db.select().from(cities).where(eq(cities.slug, 'socorro'));
  if (!city) throw new Error('seed city missing');
  const own = async (slug: string) => {
    const [row] = await t.db
      .insert(businesses)
      .values({ cityId: city.id, slug, name: 'Fotos de teste', claimState: 'claimed' })
      .returning({ id: businesses.id });
    if (!row) throw new Error('business not created');
    await t.db
      .insert(businessMembers)
      .values({ businessId: row.id, userId: person.userId, role: 'owner', status: 'active' });
    return row.id;
  };
  mine = await own('fotos-de-teste');
  theirs = await own('fotos-de-teste-2');
  const created = await owner.post(`/api/v1/businesses/${mine}/services`).send(service).expect(201);
  serviceId = (created.body as { data: { id: string } }).data.id;
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('fotos de serviço', () => {
  it('vincula até 5, bloqueia vínculo cruzado e apaga ao remover', async () => {
    const first = await upload(owner, mine);
    const added = await owner.post(photos(mine, serviceId)).send({ mediaId: first });
    expect(added.status).toBe(201);
    const body = (
      added.body as {
        data: { items: { mediaId: string; url: string }[]; used: number; limit: number };
      }
    ).data;
    expect(body).toMatchObject({ used: 1, limit: 5 });
    expect(body.items[0]?.url).toContain('http');

    // A mesma imagem não vai para dois lugares, e imagem de outra finalidade não serve.
    expect((await owner.post(photos(mine, serviceId)).send({ mediaId: first })).status).toBe(422);
    const logo = await upload(owner, mine, 'business_logo');
    expect((await owner.post(photos(mine, serviceId)).send({ mediaId: logo })).status).toBe(422);
    // Mídia de outro negócio do mesmo dono também não.
    const foreign = await upload(owner, theirs);
    expect((await owner.post(photos(mine, serviceId)).send({ mediaId: foreign })).status).toBe(422);

    // Quem não administra o negócio não lista nem altera.
    expect((await stranger.get(photos(mine, serviceId))).status).toBe(404);
    expect((await stranger.post(photos(mine, serviceId)).send({ mediaId: first })).status).toBe(
      404,
    );
    // O serviço de um negócio não aparece pelo outro.
    expect((await owner.get(photos(theirs, serviceId))).status).toBe(404);

    for (let index = 1; index < 5; index += 1) {
      const next = await upload(owner, mine);
      expect((await owner.post(photos(mine, serviceId)).send({ mediaId: next })).status).toBe(201);
    }
    const sixth = await upload(owner, mine);
    const full = await owner.post(photos(mine, serviceId)).send({ mediaId: sixth });
    expect(full.status).toBe(409);

    const removed = await owner.delete(`${photos(mine, serviceId)}/${first}`);
    expect(removed.status).toBe(200);
    expect((removed.body as { data: { used: number } }).data.used).toBe(4);
    const [gone] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, first));
    expect(gone?.status).toBe('deleted');
    expect(
      await t.db.select().from(catalogMedia).where(eq(catalogMedia.mediaId, first)),
    ).toHaveLength(0);
    // Agora há vaga para a sexta.
    expect((await owner.post(photos(mine, serviceId)).send({ mediaId: sixth })).status).toBe(201);
  });

  it('mostra capa, galeria e fotos do serviço na página do negócio', async () => {
    await t.db
      .update(businesses)
      .set({ moderationStatus: 'approved' })
      .where(eq(businesses.id, mine));
    for (const role of ['cover', 'gallery'] as const) {
      const mediaId = await upload(owner, mine, `business_${role}`);
      await owner.post(`/api/v1/businesses/${mine}/gallery`).send({ mediaId, role }).expect(201);
    }

    const res = await stranger.get('/api/v1/profiles/fotos-de-teste/details');
    expect(res.status).toBe(200);
    const page = (
      res.body as {
        data: {
          coverUrl: string | null;
          galleryUrls: string[];
          services: { photoUrls: string[] }[];
        };
      }
    ).data;
    expect(page.coverUrl).toContain('http');
    expect(page.galleryUrls).toHaveLength(1);
    expect(page.services[0]?.photoUrls).toHaveLength(5);
    // Perfil gratuito: visitante não recebe página nem foto.
    await request(t.app.getHttpServer()).get('/api/v1/profiles/fotos-de-teste/public').expect(404);
  });

  it('perfil profissional entrega URL de CDN e o texto alternativo de quem enviou', async () => {
    const [plan] = await t.db.select().from(plans).where(eq(plans.code, 'professional_plus'));
    const [member] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, mine));
    if (!plan || !member) throw new Error('fixtures missing');
    const now = new Date();
    await t.db.insert(subscriptions).values({
      userId: member.userId,
      planId: plan.id,
      audience: 'professional',
      businessId: mine,
      status: 'comped',
      source: 'manual_grant',
      startsAt: now,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(now.getTime() + 86_400_000),
    });
    const mediaId = await upload(owner, mine, 'business_gallery');
    await owner
      .post(`/api/v1/businesses/${mine}/gallery`)
      .send({ mediaId, role: 'gallery', altText: 'Quadro de luz instalado' })
      .expect(201);

    const res = await request(t.app.getHttpServer())
      .get('/api/v1/profiles/fotos-de-teste/public')
      .expect(200);
    const page = (
      res.body as {
        data: { coverUrl: string; galleryUrls: string[]; galleryAlts: (string | null)[] };
      }
    ).data;
    const cdn = `https://cdn.exemplo.test/public/profiles/${mine}/`;
    expect(page.coverUrl.startsWith(cdn)).toBe(true);
    expect(page.galleryUrls.every((url) => url.startsWith(cdn))).toBe(true);
    expect(page.galleryAlts).toContain('Quadro de luz instalado');
  });
});
