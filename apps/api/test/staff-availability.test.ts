import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  businesses,
  businessMembers,
  cities,
  services,
  serviceStaff,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Body<T> {
  data: T;
  error?: { fieldErrors?: { path: string }[] };
}
interface Staff {
  id: string;
  isSelf: boolean;
  isActive: boolean;
  serviceIds: string[];
}

let t: TestApp;
let owner: Agent;
let other: Agent;
let base: string;
let serviceId: string;
let foreignServiceId: string;

const data = (body: unknown) => (body as Body<never>).data as unknown;

const paths = (body: unknown) =>
  (body as Body<unknown>).error?.fieldErrors?.map((item) => item.path);
const staff = (patch: Record<string, unknown> = {}) => ({
  displayName: 'Profissional Exemplo',
  bio: null,
  isActive: true,
  isSelf: false,
  serviceIds: [],
  ...patch,
});
const service = {
  name: 'Visita técnica',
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

beforeAll(async () => {
  t = await startTestApp();
  const session = await signUpVerified(t);
  owner = session.agent;
  other = (await signUpVerified(t)).agent;
  await seedDirectory(t.db, session.userId);
  const [city] = await t.db.select().from(cities).where(eq(cities.slug, 'socorro'));
  if (!city) throw new Error('seed city missing');
  // Negócios próprios, sem aprovação, para não aparecerem na busca dos outros testes.
  const own = async (slug: string) => {
    const [row] = await t.db
      .insert(businesses)
      .values({ cityId: city.id, slug, name: 'Agenda de teste', claimState: 'claimed' })
      .returning({ id: businesses.id });
    if (!row) throw new Error('business not created');
    await t.db
      .insert(businessMembers)
      .values({ businessId: row.id, userId: session.userId, role: 'owner', status: 'active' });
    return row.id;
  };
  const mine = { id: await own('agenda-de-teste') };
  const theirs = { id: await own('agenda-de-teste-2') };
  base = `/api/v1/businesses/${mine.id}`;
  const created = await owner.post(`${base}/services`).send(service).expect(201);
  serviceId = (data(created.body) as { id: string }).id;
  const foreign = await owner
    .post(`/api/v1/businesses/${theirs.id}/services`)
    .send(service)
    .expect(201);
  foreignServiceId = (data(foreign.body) as { id: string }).id;
});

afterAll(async () => {
  await t.close();
});

describe('equipe', () => {
  it('cadastra com serviços, liga a própria conta uma vez e remove', async () => {
    const created = await owner
      .post(`${base}/staff`)
      .send(staff({ isSelf: true, serviceIds: [serviceId] }))
      .expect(201);
    const first = data(created.body) as Staff;
    expect([first.isSelf, first.serviceIds]).toEqual([true, [serviceId]]);

    const again = await owner.post(`${base}/staff`).send(staff({ isSelf: true }));
    expect(paths(again.body)).toEqual(['isSelf']);

    await owner.delete(`${base}/staff/${first.id}`).expect(200);
    await owner.get(`${base}/staff/${first.id}`).expect(404);
  });

  it('recusa serviço de outro negócio, no serviço e no banco', async () => {
    const res = await owner.post(`${base}/staff`).send(staff({ serviceIds: [foreignServiceId] }));
    expect(paths(res.body)).toEqual(['serviceIds']);

    const created = await owner.post(`${base}/staff`).send(staff()).expect(201);
    const [own] = await t.db.select().from(services).where(eq(services.id, serviceId));
    if (!own) throw new Error('service missing');
    await expect(
      t.db
        .insert(serviceStaff)
        .values({ serviceId: foreignServiceId, staffMemberId: (data(created.body) as Staff).id }),
    ).rejects.toThrow();
  });

  it('terceiros recebem 404', async () => {
    await other.get(`${base}/staff`).expect(404);
    await other.get(`${base}/availability/hours`).expect(404);
    await other
      .put(`${base}/availability/hours`)
      .send({ staffId: null, intervals: [] })
      .expect(404);
  });
});

describe('expediente e bloqueios', () => {
  const hours = `availability/hours`;

  it('substitui o horário padrão sem misturar com o do profissional', async () => {
    const created = await owner.post(`${base}/staff`).send(staff()).expect(201);
    const staffId = (data(created.body) as Staff).id;
    const monday = { weekday: 1, start: '08:00', end: '12:00' };

    await owner
      .put(`${base}/${hours}`)
      .send({ staffId: null, intervals: [monday] })
      .expect(200);
    await owner
      .put(`${base}/${hours}`)
      .send({ staffId, intervals: [{ weekday: 2, start: '13:00', end: '18:00' }] })
      .expect(200);

    const standard = await owner.get(`${base}/${hours}`).expect(200);
    expect((data(standard.body) as { intervals: unknown[] }).intervals).toEqual([monday]);
  });

  it('recusa intervalos sobrepostos ou invertidos', async () => {
    const res = await owner.put(`${base}/${hours}`).send({
      staffId: null,
      intervals: [
        { weekday: 1, start: '08:00', end: '12:00' },
        { weekday: 1, start: '11:00', end: '13:00' },
      ],
    });
    expect([res.status, paths(res.body)]).toEqual([422, ['intervals.1']]);
  });

  it('converte o bloqueio do fuso do negócio para UTC e permite remover', async () => {
    const created = await owner
      .post(`${base}/availability/exceptions`)
      .send({
        staffId: null,
        kind: 'closed',
        startsAt: '2030-01-10T09:00',
        endsAt: '2030-01-10T18:00',
        reason: 'Feriado',
      })
      .expect(201);
    const block = data(created.body) as { id: string; startsAt: string };
    expect(block.startsAt).toBe('2030-01-10T12:00:00.000Z');

    const listed = await owner.get(`${base}/availability/exceptions`).expect(200);
    expect((data(listed.body) as { id: string }[]).map((item) => item.id)).toContain(block.id);

    await owner.delete(`${base}/availability/exceptions/${block.id}`).expect(200);
    await owner.delete(`${base}/availability/exceptions/${block.id}`).expect(404);
  });
});
