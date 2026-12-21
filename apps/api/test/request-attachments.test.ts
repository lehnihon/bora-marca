import { randomUUID } from 'node:crypto';

import sharp from 'sharp';
import request from 'supertest';

import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  businessQuoteCategories,
  categories,
  neighborhoods,
  mediaAssets,
  mediaVariants,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { NotificationPipeline } from '../src/modules/notifications/notification-pipeline.js';
import { OpenRequestFanOutSweep } from '../src/modules/quotes/open-request-fanout.sweep.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, fundCredits, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Request {
  id: string;
  status: string;
  businessName: string | null;
  customerName: string;
  customerPhone: string | null;
  address: string | null;
  district: string | null;
  quotes: { id: string; businessName: string }[];
  actions: string[];
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let customer: Agent;
let first: { agent: Agent; base: string; businessId: string };
let second: { agent: Agent; base: string; businessId: string };
let district: string;

const data = (res: { body: unknown }) => (res.body as { data: Request }).data;
const post = (patch: Record<string, unknown> = {}, key: string = randomUUID()) =>
  customer
    .post('/api/v1/open-service-requests')
    .set('idempotency-key', key)
    .send({
      citySlug: 'socorro',
      categorySlug: 'eletrica',
      neighborhoodSlug: district,
      description: 'Trocar o disjuntor do quadro.',
      urgency: 'standard',
      context: 'home_service',
      addressLine: 'Rua Reservada, 42',
      preferredDate: null,
      ...patch,
    });
/** Roda o worker que convida, como faria a fila. */
const fanOut = async () => {
  await t.app.get(NotificationPipeline).drain();
  await t.app.get(OpenRequestFanOutSweep).run(new Date());
  t.app.get(NotificationPipeline).kick();
  await t.app.get(NotificationPipeline).drain();
};
const ask = async (patch: Record<string, unknown> = {}, key: string = randomUUID()) => {
  const res = await post(patch, key);
  await fanOut();
  return res;
};
const offer = (provider: typeof first, requestId: string, amountMinor: number) =>
  provider.agent
    .post(`${provider.base}/${requestId}/quotes`)
    .set('idempotency-key', randomUUID())
    .send({
      amountMinor,
      description: 'Troca do disjuntor.',
      conditions: null,
      travelTerms: null,
      durationMinutes: null,
      proposedStartsAt: null,
      validUntil: new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10),
    });

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const owners = [await signUpVerified(t), await signUpVerified(t)] as const;
  const session = await signUpVerified(t, { name: 'Maria Teste Silva' });
  customer = session.agent;
  await fundCredits(t, session.userId);
  await seedDirectory(t.db, (await signUpVerified(t)).userId);
  const [category] = await t.db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, 'eletrica'), eq(categories.kind, 'service')));
  const [seeded] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  if (!category || !seeded) throw new Error('seed missing');
  const [other] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'hidraulica-exemplo-rural'));
  if (!other) throw new Error('seed missing');
  const [area] = await t.db
    .select()
    .from(neighborhoods)
    .where(eq(neighborhoods.cityId, seeded.cityId));
  district =
    area?.slug ??
    (
      await t.db
        .insert(neighborhoods)
        .values({
          cityId: seeded.cityId,
          name: 'Centro',
          slug: 'centro',
          source: 'seed',
          centroidLatitude: -22.59,
          centroidLongitude: -46.53,
        })
        .returning()
    )[0]?.slug ??
    '';
  const providers = [];
  for (const [index, business] of [seeded, other].entries()) {
    const owner = owners[index];
    if (!owner) throw new Error('owner missing');
    await t.db
      .insert(businessMembers)
      .values({ businessId: business.id, userId: owner.userId, role: 'owner', status: 'active' })
      .onConflictDoNothing();
    await t.db
      .insert(businessQuoteCategories)
      .values({ businessId: business.id, categoryId: category.id, isActive: true })
      .onConflictDoNothing();
    providers.push({
      agent: owner.agent,
      base: `/api/v1/businesses/${business.id}/opportunities`,
      businessId: business.id,
    });
  }
  [first, second] = providers as [typeof first, typeof second];
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

interface Intent {
  data: { media: { id: string }; upload: { url: string; headers: Record<string, string> } };
}

/** Envia uma foto de pedido pelo caminho real e espera o processamento. */
async function photo(agent: Agent, requestId: string): Promise<string> {
  const image = await sharp({
    create: { width: 300, height: 300, channels: 3, background: '#d7632a' },
  })
    .png()
    .toBuffer();
  const res = await agent.post('/api/v1/media/uploads').send({
    purpose: 'request_attachment',
    contextId: requestId,
    contentType: 'image/png',
    byteSize: image.length,
  });
  if (res.status !== 201) throw new Error(`upload intent ${String(res.status)}`);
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

describe('fotos do pedido', () => {
  it('só o cliente envia, até 3, e convidados não veem antes do aceite', async () => {
    const { id } = data(await ask());
    const url = `/api/v1/service-requests/${id}/attachments`;
    const stranger = (await signUpVerified(t)).agent;
    expect(
      (
        await stranger.post('/api/v1/media/uploads').send({
          purpose: 'request_attachment',
          contextId: id,
          contentType: 'image/png',
          byteSize: 100,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await first.agent.post('/api/v1/media/uploads').send({
          purpose: 'request_attachment',
          contextId: id,
          contentType: 'image/png',
          byteSize: 100,
        })
      ).status,
    ).toBe(404);

    let last = '';
    for (let count = 0; count < 3; count += 1) {
      last = await photo(customer, id);
      await customer.post(url).send({ mediaId: last }).expect(201);
    }
    // Repetir o envio da terceira não duplica nem responde "limite atingido".
    const again = await customer.post(url).send({ mediaId: last }).expect(201);
    expect((again.body as { data: { items: unknown[] } }).data.items).toHaveLength(3);
    const variants = await t.db
      .select({ key: mediaVariants.variantKey })
      .from(mediaVariants)
      .where(eq(mediaVariants.mediaId, last));
    expect(variants.map((variant) => variant.key).sort()).toEqual([
      'request_1280',
      'request_320',
      'request_720',
    ]);
    const fourth = await photo(customer, id);
    expect((await customer.post(url).send({ mediaId: fourth })).status).toBe(409);

    const mine = (await customer.get(url)).body as {
      data: { items: { mediaId: string; url: string }[]; canEdit: boolean };
    };
    expect(mine.data.items).toHaveLength(3);
    expect(mine.data.canEdit).toBe(true);
    // O convidado só entra pelas oportunidades, sem acesso às fotos.
    expect((await first.agent.get(url)).status).toBe(404);
    expect((await stranger.get(url)).status).toBe(404);

    const removed = mine.data.items[0]?.mediaId ?? '';
    await customer.delete(`${url}/${removed}`).expect(200);
    expect((await customer.delete(`${url}/${removed}`)).status).toBe(404);
    await customer.post(url).send({ mediaId: fourth }).expect(201);
  });

  it('depois do aceite o negócio escolhido vê as fotos e ninguém mais edita', async () => {
    const { id } = data(await ask());
    const url = `/api/v1/service-requests/${id}/attachments`;
    await customer
      .post(url)
      .send({ mediaId: await photo(customer, id) })
      .expect(201);
    expect((await offer(first, id, 1000)).status).toBe(201);
    const quote = data(await customer.get(`/api/v1/service-requests/${id}`)).quotes[0];
    await customer
      .post(`/api/v1/service-requests/${id}/quotes/${quote?.id ?? ''}/accept`)
      .send({ paymentMethod: 'pix' })
      .expect(200);
    const seen = (await first.agent.get(url)).body as {
      data: { items: unknown[]; canEdit: boolean };
    };
    expect(seen.data).toMatchObject({ canEdit: false });
    expect(seen.data.items).toHaveLength(1);
    expect((await second.agent.get(url)).status).toBe(404);
    const late = await photo(customer, id).catch(() => null);
    expect(late).toBeNull();
    expect((await customer.post(url).send({ mediaId: randomUUID() })).status).toBe(409);
  });
});
