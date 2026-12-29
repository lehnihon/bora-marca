import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  availabilityRules,
  businesses,
  items,
  itemStaff,
  staffMembers,
} from '../src/database/schema/index.js';
import {
  at,
  createShop,
  createShopRefs,
  dateIn,
  must,
  type Shop,
  type ShopRefs,
} from './booking-fixtures.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

let t: TestApp;
let refs: ShopRefs;

beforeAll(async () => {
  t = await startTestApp();
  refs = await createShopRefs(t);
});
afterAll(async () => {
  await t.close();
});

const data = (res: { body: unknown }) => (res.body as { data: unknown }).data;
const book = async (s: Shop, itemId: string, startsAt: string) => {
  const customer = await signUpVerified(t);
  return customer.agent
    .post('/api/v1/appointments')
    .set('Idempotency-Key', randomUUID())
    .send({
      businessSlug: s.slug,
      items: [{ itemId, quantity: 1 }],
      staffId: null,
      startsAt,
      paymentMethod: 'pix',
      notes: null,
    });
};
const slots = async (s: Shop, date: string) =>
  data(
    await request(t.app.getHttpServer()).get(
      `/api/v1/profiles/${s.slug}/booking/slots?items=${s.itemId}:1&date=${date}`,
    ),
  ) as { startsAt: string }[];

/** Segundo item, sem profissional ligado. */
async function looseItem(s: Shop) {
  const [first] = await t.db.select().from(items).where(eq(items.id, s.itemId));
  const [row] = await t.db
    .insert(items)
    .values({ ...must(first), id: randomUUID(), slug: `solto-${randomUUID()}`, name: 'Avulso' })
    .returning({ id: items.id });
  return must(row).id;
}

describe('brechas da marcação', () => {
  it('quem trabalha sozinho não recebe dois no mesmo horário', async () => {
    const s = await createShop(t, refs, { staff: 1 });
    const loose = await looseItem(s);
    const date = dateIn(3);
    const [first, second] = await Promise.all([
      book(s, s.itemId, at(date, '10:00')),
      book(s, loose, at(date, '10:00')),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
  });

  it('com equipe, o horário sem profissional ocupa todos, e os da equipe não se bloqueiam', async () => {
    const s = await createShop(t, refs, { staff: 2 });
    const loose = await looseItem(s);
    const date = dateIn(3);
    expect((await book(s, s.itemId, at(date, '10:00'))).status).toBe(201);
    expect((await book(s, s.itemId, at(date, '10:00'))).status).toBe(201);
    expect((await book(s, loose, at(date, '10:00'))).status).toBe(409);
    expect((await book(s, loose, at(date, '12:00'))).status).toBe(201);
    expect((await book(s, s.itemId, at(date, '12:00'))).status).toBe(409);
  });

  it('item com a equipe toda fora da agenda não oferece horário', async () => {
    const s = await createShop(t, refs, { staff: 1 });
    await t.db
      .update(staffMembers)
      .set({ isActive: false })
      .where(eq(staffMembers.id, must(s.staffIds[0])));
    const date = dateIn(3);
    expect(await slots(s, date)).toEqual([]);
    expect((await book(s, s.itemId, at(date, '10:00'))).status).toBe(409);
    await t.db.delete(itemStaff).where(eq(itemStaff.itemId, s.itemId));
    expect((await slots(s, date)).length).toBeGreaterThan(0);
  });

  it('respeita a antecedência mínima escolhida e informa o que falta', async () => {
    const s = await createShop(t, refs);
    const settings = `/api/v1/businesses/${s.businessId}/availability/settings`;
    expect(data(await s.owner.agent.get(settings))).toEqual({
      minNoticeMinutes: 120,
      missing: [],
    });
    await t.db
      .update(businesses)
      .set({ bookingMinNoticeMinutes: 1440 })
      .where(eq(businesses.id, s.businessId));
    for (const slot of await slots(s, dateIn(1))) {
      expect(new Date(slot.startsAt).getTime()).toBeGreaterThan(Date.now() + 86_400_000);
    }
    expect(await slots(s, dateIn(0))).toEqual([]);
    const saved = await s.owner.agent.put(settings).send({ minNoticeMinutes: 0 });
    expect(saved.status).toBe(200);
    expect((await s.owner.agent.put(settings).send({ minNoticeMinutes: 30 })).status).toBe(422);
    const intruder = await signUpVerified(t);
    expect((await intruder.agent.get(settings)).status).toBe(404);

    await t.db.delete(availabilityRules).where(eq(availabilityRules.businessId, s.businessId));
    expect(data(await s.owner.agent.get(settings))).toMatchObject({ missing: ['hours'] });
  });

  it('avisa quantas reservas ficam fora do novo expediente', async () => {
    const s = await createShop(t, refs);
    const date = dateIn(3);
    expect((await book(s, s.itemId, at(date, '10:00'))).status).toBe(201);
    const base = `/api/v1/businesses/${s.businessId}/availability`;
    const hours = await s.owner.agent.put(`${base}/hours`).send({ staffId: null, intervals: [] });
    expect(data(hours)).toMatchObject({ outsideAppointments: 1 });
    const block = await s.owner.agent.post(`${base}/exceptions`).send({
      staffId: null,
      kind: 'closed',
      startsAt: `${date}T00:00`,
      endsAt: `${date}T23:59`,
      reason: null,
    });
    expect(data(block)).toMatchObject({ outsideAppointments: 1 });
  });
});
