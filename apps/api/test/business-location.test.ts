import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  auditLogs,
  businesses,
  businessLocations,
  businessMembers,
  neighborhoods,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Location {
  precision: string;
  source: string | null;
  neighborhoodSlug: string | null;
  point: { source: string; latitude: number } | null;
}

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let owner: Agent;
let businessId: string;
let neighborhood: typeof neighborhoods.$inferSelect;

const url = () => `/api/v1/businesses/${businessId}/location`;
const body = (patch: Record<string, unknown> = {}) => ({
  addressLine1: 'Rua de Teste, 10',
  addressLine2: null,
  postalCode: '13960000',
  neighborhoodSlug: neighborhood.slug,
  visibility: 'neighborhood_only',
  pin: near(20),
  ...patch,
});
const save = (patch: Record<string, unknown> = {}, agent: Agent = owner) =>
  agent.put(url()).send(body(patch));
const data = (res: { body: unknown }) => (res.body as { data: Location }).data;
const near = (accuracyM: number | null, source = 'device_gps') => ({
  latitude: neighborhood.centroidLatitude + 0.001,
  longitude: neighborhood.centroidLongitude,
  source,
  accuracyM,
});
const agentGet = () => owner.get(url());
const stored = async () => {
  const [row] = await t.db
    .select()
    .from(businessLocations)
    .where(eq(businessLocations.businessId, businessId));
  return row;
};

beforeAll(async () => {
  // Banco próprio: mudar a unidade de um negócio do seed mexeria nas distâncias de outros arquivos.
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
  const [row] = await t.db
    .select()
    .from(neighborhoods)
    .where(eq(neighborhoods.cityId, business.cityId))
    .limit(1);
  if (!row) throw new Error('seed neighborhood missing');
  neighborhood = row;
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('localização do negócio', () => {
  it('quem não administra recebe 404', async () => {
    const stranger = (await signUpVerified(t)).agent;
    expect((await stranger.get(url())).status).toBe(404);
    expect((await save({}, stranger)).status).toBe(404);
  });

  it('sem ponto marcado não salva', async () => {
    const res = await save({ pin: null });
    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).toContain('pin');
  });

  it('o ponto marcado vale como exato e volta só para quem administra', async () => {
    const saved = await save({ pin: near(null, 'manual_pin') });
    expect(data(saved)).toMatchObject({
      precision: 'exact',
      source: 'manual_pin',
      neighborhoodSlug: neighborhood.slug,
      point: { source: 'manual_pin', latitude: near(null).latitude },
    });
    expect(await stored()).toMatchObject({ accuracyM: null, latitude: near(null).latitude });
    expect(data(await agentGet()).point).not.toBeNull();
  });

  it('o ponto é mantido enquanto o endereço não muda', async () => {
    await save();
    expect(data(await save({ pin: null, visibility: 'exact' })).source).toBe('device_gps');
    expect((await save({ pin: null, addressLine1: 'Outra rua, 5' })).status).toBe(422);
  });

  it('recusa posição imprecisa, ponto longe do bairro ou bairro desconhecido', async () => {
    for (const patch of [
      { pin: near(2_000) },
      { pin: near(null) },
      { pin: { latitude: -10, longitude: -40, source: 'manual_pin', accuracyM: null } },
      { neighborhoodSlug: `nao-existe-${randomUUID()}` },
    ]) {
      expect((await save(patch)).status).toBe(422);
    }
  });

  it('a auditoria registra a mudança sem endereço nem coordenada', async () => {
    await save();
    const rows = await t.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, 'business_location_updated'));
    expect(rows.length).toBeGreaterThan(0);
    const text = JSON.stringify(rows);
    expect(text).not.toContain('Rua de Teste');
    expect(text).not.toContain('latitude');
  });

  it('coordenada fora das faixas é 422 e gravações simultâneas deixam uma só unidade', async () => {
    for (const patch of [{ latitude: 91 }, { longitude: -181 }, { accuracyM: -1 }]) {
      expect((await save({ pin: { ...near(10), ...patch } })).status).toBe(422);
    }
    const before = (await t.db.select().from(businessLocations)).length;
    const results = await Promise.all([
      save({ addressLine1: 'Rua A, 1' }),
      save({ addressLine1: 'Rua B, 2' }),
      save({ pin: near(15) }),
    ]);
    expect(results.map((res) => res.status)).toEqual([200, 200, 200]);
    expect((await t.db.select().from(businessLocations)).length).toBe(before);
  });
});
