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
  gps: null,
  ...patch,
});
const save = (patch: Record<string, unknown> = {}, agent: Agent = owner) =>
  agent.put(url()).send(body(patch));
const data = (res: { body: unknown }) => (res.body as { data: Location }).data;
const near = (accuracyM: number) => ({
  latitude: neighborhood.centroidLatitude + 0.001,
  longitude: neighborhood.centroidLongitude,
  accuracyM,
});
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

  it('sem GPS usa o centroide do bairro; sem bairro não inventa coordenada', async () => {
    const byNeighborhood = await save();
    expect(byNeighborhood.status).toBe(200);
    expect(data(byNeighborhood)).toMatchObject({
      source: 'neighborhood_centroid',
      neighborhoodSlug: neighborhood.slug,
    });
    expect((await stored())?.latitude).toBe(neighborhood.centroidLatitude);

    const none = await save({ neighborhoodSlug: null });
    expect(data(none)).toMatchObject({ precision: 'city', source: null });
    expect(await stored()).toMatchObject({ latitude: null, longitude: null });
  });

  it('a posição do aparelho vale enquanto o endereço não muda, e não volta na resposta', async () => {
    const captured = await save({ gps: near(20) });
    expect(data(captured)).toMatchObject({ precision: 'exact', source: 'device_gps' });
    expect(JSON.stringify(captured.body)).not.toContain('latitude');

    expect(data(await save({ visibility: 'exact' })).source).toBe('device_gps');
    expect(data(await save({ addressLine1: 'Outra rua, 5' })).source).toBe('neighborhood_centroid');
  });

  it('recusa posição imprecisa, longe do bairro ou bairro desconhecido', async () => {
    for (const patch of [
      { gps: near(2_000) },
      { gps: { latitude: -10, longitude: -40, accuracyM: 10 } },
      { neighborhoodSlug: `nao-existe-${randomUUID()}` },
    ]) {
      expect((await save(patch)).status).toBe(422);
    }
  });

  it('a auditoria registra a mudança sem endereço nem coordenada', async () => {
    await save({ gps: near(20) });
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
    for (const gps of [
      { latitude: 91, longitude: 0, accuracyM: 10 },
      { latitude: 0, longitude: -181, accuracyM: 10 },
      { latitude: 0, longitude: 0, accuracyM: -1 },
    ]) {
      expect((await save({ gps })).status).toBe(422);
    }
    const before = (await t.db.select().from(businessLocations)).length;
    const results = await Promise.all([
      save({ addressLine1: 'Rua A, 1' }),
      save({ addressLine1: 'Rua B, 2' }),
      save({ gps: near(15) }),
    ]);
    expect(results.map((res) => res.status)).toEqual([200, 200, 200]);
    expect((await t.db.select().from(businessLocations)).length).toBe(before);
  });

  it('bairro rural sem centroide preciso não vira posição exata', async () => {
    const [rural] = await t.db
      .insert(neighborhoods)
      .values({
        cityId: neighborhood.cityId,
        name: 'Zona rural de teste',
        slug: `rural-${randomUUID().slice(0, 8)}`,
        source: 'seed',
        precision: 'city',
        centroidLatitude: neighborhood.centroidLatitude,
        centroidLongitude: neighborhood.centroidLongitude,
      })
      .returning();
    if (!rural) throw new Error('neighborhood missing');
    const saved = await save({ neighborhoodSlug: rural.slug });
    expect(saved.status).toBe(200);
    expect(data(saved).precision).toBe('city');
    expect(JSON.stringify(saved.body)).not.toContain('latitude');
  });
});
