import { randomUUID } from 'node:crypto';

import type {
  Appointment,
  BusinessProfile,
  DayAvailability,
  FavoriteBusiness,
  Slot,
} from '@bora-marca/contracts';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  availabilityExceptions,
  businesses,
  businessCapabilities,
  categories,
  cities,
  mediaAssets,
} from '../src/database/schema/index.js';
import {
  at,
  createShop,
  createShopRefs,
  dateIn,
  type Shop,
  type ShopRefs,
} from './booking-fixtures.js';
import { createTestDatabase } from './global-setup.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

type Account = Awaited<ReturnType<typeof signUpVerified>>;
interface Listed {
  slug: string;
  bookable: boolean;
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let shop: Shop;
let refs: ShopRefs;
let citySlug: string;
let categorySlug: string;
let customer: Account;

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- o tipo vem de quem chama
const dataOf = <T>(res: { body: unknown }) => (res.body as { data: T }).data;
const anonymous = () => request(t.app.getHttpServer());

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  refs = await createShopRefs(t);
  const [city] = await t.db.select().from(cities).where(eq(cities.id, refs.cityId));
  const [category] = await t.db
    .update(categories)
    .set({ isActive: true })
    .where(eq(categories.id, refs.categoryId))
    .returning();
  if (!city || !category) throw new Error('fixtures missing');
  citySlug = city.slug;
  categorySlug = category.slug;
  shop = await createShop(t, refs);
  customer = await signUpVerified(t, { name: 'Cliente da Foto' });
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

const businessesPath = () => `/api/v1/cities/${citySlug}/businesses`;

describe('busca por nome e agenda ativa', () => {
  it('acha pelo começo do nome, sem acento, e diz se dá para marcar', async () => {
    const found = dataOf<Listed[]>(await customer.agent.get(`${businessesPath()}?name=atelie`));
    expect(found).toMatchObject([{ slug: shop.slug, bookable: true }]);
    expect(dataOf(await customer.agent.get(`${businessesPath()}?name=visita`))).toEqual([]);
  });

  it('sem agenda ligada não oferece marcar', async () => {
    const off = await createShop(t, refs);
    await t.db
      .delete(businessCapabilities)
      .where(eq(businessCapabilities.businessId, off.businessId));
    const found = dataOf<Listed[]>(await customer.agent.get(businessesPath()));
    expect(found.find((item) => item.slug === off.slug)).toMatchObject({ bookable: false });
  });
});

describe('GET /api/v1/cities/:citySlug/availability', () => {
  const path = (date: string) =>
    `/api/v1/cities/${citySlug}/availability?category=${categorySlug}&date=${date}`;

  it('exige sessão', async () => {
    expect((await anonymous().get(path(dateIn(2)))).status).toBe(401);
  });

  it('lista os horários livres e tira o que foi reservado', async () => {
    const date = dateIn(2);
    const before = dataOf<DayAvailability[]>(await customer.agent.get(path(date)));
    expect(before).toHaveLength(1);
    expect(before[0]).toMatchObject({ businessSlug: shop.slug, itemName: 'Visita técnica' });
    const startsAt = at(date, '10:00');
    expect(before[0]?.slots.map((slot) => slot.startsAt)).toContain(startsAt);

    await customer.agent
      .post('/api/v1/appointments')
      .set('Idempotency-Key', randomUUID())
      .send({
        businessSlug: shop.slug,
        items: [{ itemId: shop.itemId, quantity: 1 }],
        staffId: null,
        startsAt,
        paymentMethod: 'pix',
        notes: null,
      })
      .expect(201);
    const after = dataOf<DayAvailability[]>(await customer.agent.get(path(date)));
    expect(after[0]?.slots.map((slot) => slot.startsAt)).not.toContain(startsAt);
  });

  it('o calendário traz os dias com alguém livre, menos para quem administra', async () => {
    const days = `/api/v1/cities/${citySlug}/availability/days?category=${categorySlug}&from=${dateIn(2)}&to=${dateIn(4)}`;
    expect(dataOf<string[]>(await customer.agent.get(days))).toContain(dateIn(3));
    expect(dataOf<string[]>(await shop.owner.agent.get(days))).toEqual([]);
  });

  it('em lote, dá os mesmos dias e horários da reserva, com equipe, bloqueio e horário ocupado', async () => {
    const team = await createShop(t, refs, { staff: 2 });
    const [blocked, partial, date] = [dateIn(5), dateIn(6), dateIn(7)];
    const [first] = team.staffIds;
    await t.db.insert(availabilityExceptions).values([
      // Negócio fechado num dia; no outro, só um profissional fora pela manhã.
      {
        businessId: team.businessId,
        kind: 'closed',
        startsAt: new Date(at(blocked, '00:00')),
        endsAt: new Date(at(partial, '00:00')),
      },
      {
        businessId: team.businessId,
        staffMemberId: first,
        kind: 'closed',
        startsAt: new Date(at(partial, '08:00')),
        endsAt: new Date(at(partial, '12:00')),
      },
    ]);
    await customer.agent
      .post('/api/v1/appointments')
      .set('Idempotency-Key', randomUUID())
      .send({
        businessSlug: team.slug,
        items: [{ itemId: team.itemId, quantity: 1 }],
        staffId: first,
        startsAt: at(date, '10:00'),
        paymentMethod: 'pix',
        notes: null,
      })
      .expect(201);

    const profile = `/api/v1/profiles/${team.slug}/booking`;
    for (const day of [blocked, partial, date]) {
      const city = dataOf<DayAvailability[]>(await customer.agent.get(path(day)));
      const own = dataOf<Slot[]>(
        await customer.agent.get(`${profile}/slots?items=${team.itemId}:1&date=${day}`),
      );
      expect(city.find((item) => item.businessSlug === team.slug)?.slots ?? []).toEqual(own);
    }
    const range = `from=${dateIn(5)}&to=${dateIn(7)}`;
    expect(
      dataOf<string[]>(await customer.agent.get(`${profile}/days?items=${team.itemId}:1&${range}`)),
    ).toEqual([partial, date]);
    // Sai da busca: os demais testes contam só com o primeiro negócio.
    await t.db
      .delete(businessCapabilities)
      .where(eq(businessCapabilities.businessId, team.businessId));
  });

  it('não oferece a quem administra o próprio negócio', async () => {
    const res = await shop.owner.agent.get(path(dateIn(2))).expect(200);
    expect(dataOf<DayAvailability[]>(res)).toEqual([]);
  });

  it('categoria desconhecida é recusada', async () => {
    const res = await customer.agent.get(
      `/api/v1/cities/${citySlug}/availability?category=nao-existe&date=${dateIn(2)}`,
    );
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });
});

describe('favoritos', () => {
  const list = async (account: Account) =>
    dataOf<FavoriteBusiness[]>(await account.agent.get('/api/v1/me/favorites'));

  it('exige sessão', async () => {
    expect((await anonymous().get('/api/v1/me/favorites')).status).toBe(401);
  });

  it('favoritar é idempotente e a lista é de cada um', async () => {
    const other = await signUpVerified(t);
    const path = `/api/v1/me/favorites/${shop.businessId}`;
    await customer.agent.put(path).expect(200);
    await customer.agent.put(path).expect(200);
    expect(await list(customer)).toMatchObject([
      { slug: shop.slug, bookable: true, hasCatalog: true, hasWhatsapp: false },
    ]);
    expect(await list(other)).toEqual([]);
    // Sem origem não há distância; a origem desconhecida é ignorada.
    expect(await list(customer)).toMatchObject([
      { verified: false, professional: false, distanceBucket: null },
    ]);
    await customer.agent.get('/api/v1/me/favorites?from=nenhum').expect(200);
    await other.agent.delete(path).expect(200);
    expect(await list(customer)).toHaveLength(1);
    await customer.agent.delete(path).expect(200);
    await customer.agent.delete(path).expect(200);
    expect(await list(customer)).toEqual([]);
  });

  it('não favorita negócio inexistente ou sem responsável', async () => {
    await customer.agent.put(`/api/v1/me/favorites/${randomUUID()}`).expect(404);
    const hidden = await createShop(t, refs);
    await t.db
      .update(businesses)
      .set({ moderationStatus: 'pending' })
      .where(eq(businesses.id, hidden.businessId));
    await customer.agent.put(`/api/v1/me/favorites/${hidden.businessId}`).expect(404);
  });
});

describe('foto do usuário', () => {
  async function upload(account: Account, contextId: string) {
    const image = await sharp({
      create: { width: 400, height: 400, channels: 3, background: '#1e2a5a' },
    })
      .png()
      .toBuffer();
    return {
      image,
      res: await account.agent.post('/api/v1/media/uploads').send({
        purpose: 'customer_photo',
        contextId,
        contentType: 'image/png',
        byteSize: image.length,
      }),
    };
  }

  const profileId = async (account: Account) =>
    dataOf<{ profile: { id: string } }>(await account.agent.get('/api/v1/me')).profile.id;

  async function ready(account: Account): Promise<string> {
    const { image, res } = await upload(account, await profileId(account));
    expect(res.status).toBe(201);
    const { media, upload: target } = dataOf<{
      media: { id: string };
      upload: { url: string; headers: Record<string, string> };
    }>(res);
    const signed = new URL(target.url);
    await anonymous()
      .put(`${signed.pathname}${signed.search}`)
      .set(target.headers)
      .send(image)
      .expect((response) => {
        expect(response.status).toBeLessThan(300);
      });
    await account.agent.post(`/api/v1/media/${media.id}/complete`).expect(200);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, media.id));
      if (row?.status === 'ready') return media.id;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('media not processed');
  }

  it('só o dono envia e usa a própria foto', async () => {
    const stranger = await signUpVerified(t);
    expect((await upload(stranger, await profileId(customer))).res.status).toBe(404);
    const mediaId = await ready(customer);
    await stranger.agent.put('/api/v1/me/photo').send({ mediaId }).expect(422);
    await stranger.agent.get(`/api/v1/media/${mediaId}`).expect(404);
    await shop.owner.agent.get(`/api/v1/media/${mediaId}`).expect(404);
  });

  it('quem atende só vê a foto com o horário confirmado; remover apaga', async () => {
    const person = await signUpVerified(t);
    const mediaId = await ready(person);
    const saved = dataOf<{ photoUrl: string | null }>(
      await person.agent.put('/api/v1/me/photo').send({ mediaId }).expect(200),
    );
    expect(saved.photoUrl).toContain('http');

    const booked = dataOf<Appointment>(
      await person.agent
        .post('/api/v1/appointments')
        .set('Idempotency-Key', randomUUID())
        .send({
          businessSlug: shop.slug,
          items: [{ itemId: shop.itemId, quantity: 1 }],
          staffId: null,
          startsAt: at(dateIn(3), '09:00'),
          paymentMethod: 'pix',
          notes: null,
        })
        .expect(201),
    );
    expect(booked.customerPhotoUrl).toBeNull();
    const seen = async () =>
      dataOf<Appointment>(await shop.owner.agent.get(`/api/v1/appointments/${booked.id}`))
        .customerPhotoUrl;
    expect(await seen()).toContain('http');

    await person.agent
      .post(`/api/v1/appointments/${booked.id}/transitions`)
      .set('Idempotency-Key', randomUUID())
      .send({ action: 'cancel', reason: 'Mudei de ideia' })
      .expect(200);
    expect(await seen()).toBeNull();

    const removed = dataOf<{ photoUrl: string | null }>(
      await person.agent.put('/api/v1/me/photo').send({ mediaId: null }).expect(200),
    );
    expect(removed.photoUrl).toBeNull();
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, mediaId));
    expect(row?.status).toBe('deleted');
  });
});

describe('ferramentas do negócio', () => {
  const tools = (account: Account, body: object) =>
    account.agent.put(`/api/v1/businesses/${shop.businessId}/tools`).send(body);
  const profile = async () =>
    dataOf<BusinessProfile>(await customer.agent.get(`/api/v1/profiles/${shop.slug}/details`));
  const all = { booking: true, catalog: true, whatsapp: true };

  it('só quem administra muda', async () => {
    expect((await tools(customer, all)).status).toBe(404);
    expect((await tools(shop.owner, { booking: false })).status).toBe(422);
  });

  it('desligado, some do perfil e é recusado', async () => {
    const res = await tools(shop.owner, { booking: false, catalog: false, whatsapp: false });
    expect(res.status).toBe(200);
    expect(await profile()).toMatchObject({
      acceptsBooking: false,
      hasWhatsapp: false,
      items: [],
    });
    await customer.agent.get(`/api/v1/profiles/${shop.slug}/whatsapp`).expect(404);
    const booking = await customer.agent
      .post('/api/v1/appointments')
      .set('Idempotency-Key', randomUUID())
      .send({
        businessSlug: shop.slug,
        items: [{ itemId: shop.itemId, quantity: 1 }],
        staffId: null,
        startsAt: at(dateIn(3), '11:00'),
        paymentMethod: 'pix',
        notes: null,
      });
    expect(booking.status).toBe(409);
    const day = `/api/v1/cities/${citySlug}/availability?category=${categorySlug}&date=${dateIn(3)}`;
    expect(dataOf<DayAvailability[]>(await customer.agent.get(day))).toEqual([]);

    expect((await tools(shop.owner, all)).status).toBe(200);
    expect(await profile()).toMatchObject({ acceptsBooking: true });
  });
});
