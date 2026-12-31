import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  inject,
  it,
  vi,
} from 'vitest';

import { businesses, businessMembers, neighborhoods } from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { NominatimAddressLookup } from '../src/modules/businesses/location/nominatim-address-lookup.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

// O fornecedor é sempre simulado: os testes nunca chamam a rede.
const search = vi.fn();
const reverse = vi.fn();

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let owner: Agent;
let businessId: string;
let neighborhood: typeof neighborhoods.$inferSelect;

const url = (path: string) => `/api/v1/businesses/${businessId}/location/${path}`;
const data = (res: { body: unknown }) => (res.body as { data: Record<string, unknown> }).data;
const here = () => ({
  latitude: neighborhood.centroidLatitude,
  longitude: neighborhood.centroidLongitude,
});
const FAR = { latitude: -10.855, longitude: -37.12 };

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp(
    { DATABASE_URL: database.url },
    { sweeps: [], addressLookup: { search, reverse } },
  );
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
  const [row] = await t.db
    .select()
    .from(neighborhoods)
    .where(eq(neighborhoods.cityId, business.cityId))
    .limit(1);
  if (!row) throw new Error('seed neighborhood missing');
  neighborhood = row;
});

beforeEach(() => {
  search.mockReset();
  reverse.mockReset();
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('consulta de endereço do negócio', () => {
  it('leva o endereço digitado ao ponto, na cidade do negócio', async () => {
    // O primeiro candidato é de outro estado; vale o que está na cidade do negócio.
    search.mockResolvedValue([FAR, here()]);
    const res = await owner.post(url('search')).send({ addressLine1: 'Rua de Teste, 10' });
    expect(res.status).toBe(200);
    expect(data(res)).toEqual({ point: here() });
    expect(search).toHaveBeenCalledWith({
      street: 'Rua de Teste, 10',
      city: 'Socorro',
      stateCode: 'SP',
    });
  });

  it('descarta resultado fora da cidade e não inventa ponto', async () => {
    search.mockResolvedValue([FAR]);
    expect(data(await owner.post(url('search')).send({ addressLine1: 'Rua X' }))).toEqual({
      point: null,
    });
    search.mockResolvedValue([]);
    expect(data(await owner.post(url('search')).send({ addressLine1: 'Rua X' }))).toEqual({
      point: null,
    });
  });

  it('leva o ponto a rua, CEP e bairro', async () => {
    reverse.mockResolvedValue({
      road: 'Rua de Teste',
      houseNumber: '16',
      postalCode: '13960000',
      suburb: neighborhood.name,
    });
    const res = await owner.post(url('reverse')).send(here());
    expect(res.status).toBe(200);
    expect(data(res)).toEqual({
      addressLine1: 'Rua de Teste, 16',
      postalCode: '13960000',
      neighborhoodSlug: neighborhood.slug,
    });
  });

  it('sem resposta do fornecedor devolve só o bairro; ponto longe nem consulta', async () => {
    reverse.mockResolvedValue(null);
    expect(data(await owner.post(url('reverse')).send(here()))).toMatchObject({
      addressLine1: null,
      neighborhoodSlug: expect.any(String) as string,
    });
    reverse.mockClear();
    expect(data(await owner.post(url('reverse')).send(FAR))).toEqual({
      addressLine1: null,
      postalCode: null,
      neighborhoodSlug: null,
    });
    expect(reverse).not.toHaveBeenCalled();
  });

  it('limita cada conta por minuto, devolvendo vazio sem erro', async () => {
    search.mockResolvedValue([here()]);
    const results = [];
    for (let i = 0; i < 12; i++) {
      results.push(await owner.post(url('search')).send({ addressLine1: `Rua ${String(i)}` }));
    }
    expect(results.every((res) => res.status === 200)).toBe(true);
    expect(data(results[11] as { body: unknown })).toEqual({ point: null });
    expect(search.mock.calls.length).toBeLessThanOrEqual(10);
  });

  it('nega a quem não administra o negócio, sem consultar', async () => {
    const other = (await signUpVerified(t, { email: `other-${randomUUID()}@example.com` })).agent;
    const res = await other.post(url('search')).send({ addressLine1: 'Rua X' });
    expect([403, 404]).toContain(res.status);
    expect((await other.post(url('reverse')).send(here())).status).toBe(res.status);
    expect(search).not.toHaveBeenCalled();
    expect(reverse).not.toHaveBeenCalled();
  });
});

describe('adaptador do Nominatim', () => {
  const make = (fetch: ReturnType<typeof vi.fn>) =>
    new NominatimAddressLookup({
      userAgent: 'test',
      minIntervalMs: 0,
      fetch: fetch as unknown as typeof globalThis.fetch,
    });
  const ok = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)));

  it('lê o ponto, identifica o app e guarda a resposta', async () => {
    const fetch = vi.fn(() => ok([{ lat: '-22.59', lon: '-46.53' }]));
    const lookup = make(fetch);
    const query = { street: 'Rua A, 10', city: 'Socorro', stateCode: 'SP' };
    expect(await lookup.search(query)).toEqual([{ latitude: -22.59, longitude: -46.53 }]);
    await lookup.search(query);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('street=Rua+A+10&city=Socorro&state=SP'),
      expect.objectContaining({
        headers: expect.objectContaining({ 'user-agent': 'test' }) as object,
      }),
    );
  });

  it('lê rua e CEP; erro, recusa ou rede fora viram nulo', async () => {
    const address = { road: 'Rua A', postcode: '13960-000', suburb: 'Centro' };
    expect(await make(vi.fn(() => ok({ address }))).reverse(FAR)).toEqual({
      road: 'Rua A',
      houseNumber: null,
      postalCode: '13960000',
      suburb: 'Centro',
    });
    expect(await make(vi.fn(() => ok({ error: 'Unable to geocode' }))).reverse(FAR)).toBeNull();
    const refused = vi.fn(() => Promise.resolve(new Response('', { status: 429 })));
    expect(await make(refused).reverse(FAR)).toBeNull();
    const offline = vi.fn(() => Promise.reject(new Error('offline')));
    const query = { street: 'Rua A', city: 'Socorro', stateCode: 'SP' };
    expect(await make(offline).search(query)).toEqual([]);
  });

  describe('limites do serviço gratuito', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const spaced = (fetch: ReturnType<typeof vi.fn>) =>
      new NominatimAddressLookup({
        userAgent: 'test',
        fetch: fetch as unknown as typeof globalThis.fetch,
      });
    const query = (street: string) => ({ street, city: 'Socorro', stateCode: 'SP' });
    const empty = { ok: true, status: 200, json: () => Promise.resolve([]) };

    it('chamadas juntas saem com 1 s entre elas, e quem esperaria demais desiste', async () => {
      const sentAt: number[] = [];
      const lookup = spaced(
        vi.fn(() => {
          sentAt.push(Date.now());
          return Promise.resolve(empty);
        }),
      );
      const all = Promise.all(
        ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((s) => lookup.search(query(s))),
      );
      await vi.advanceTimersByTimeAsync(10_000);
      await all;
      expect(sentAt.map((at) => at - (sentAt[0] ?? 0))).toEqual([0, 1000, 2000, 3000, 4000]);
    });

    it('depois de uma recusa para de consultar por 10 minutos', async () => {
      const fetch = vi.fn(() => Promise.resolve({ ...empty, ok: false, status: 429 }));
      const lookup = spaced(fetch);
      await lookup.search(query('a'));
      await lookup.search(query('b'));
      expect(fetch).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(10 * 60_000);
      await lookup.search(query('c'));
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });
});
