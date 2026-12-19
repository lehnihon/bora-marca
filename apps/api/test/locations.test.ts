import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { auditLogs, cities, neighborhoods } from '../src/database/schema/index.js';
import { NeighborhoodGeocoder } from '../src/modules/businesses/location/neighborhood-geocoder.js';
import { NeighborhoodsRepository } from '../src/modules/businesses/location/neighborhoods.repository.js';
import { startTestApp, type TestApp } from './helpers.js';

let t: TestApp;
let repo: NeighborhoodsRepository;
let cityId: string;
let inactiveCityId: string;

const source = 'test_synthetic';
const row = (name: string, slug: string, latitude = -22.59) => ({
  name,
  slug,
  centroidLatitude: latitude,
  centroidLongitude: -46.53,
  source,
  sourceReference: null,
});
interface ListBody {
  data: { id: string; name: string; slug: string; precision: string }[];
  meta: { page: { hasMore: boolean; nextCursor: string | null } };
  error?: { code: string };
}

async function list(citySlug: string, query = '') {
  const response = await request(t.app.getHttpServer()).get(
    `/api/v1/cities/${citySlug}/neighborhoods${query}`,
  );
  return { status: response.status, body: response.body as ListBody };
}

beforeAll(async () => {
  t = await startTestApp();
  repo = t.app.get(NeighborhoodsRepository);
  const created = await t.db
    .insert(cities)
    .values([
      { name: 'Cidade Ativa', slug: 'cidade-ativa', status: 'active' },
      { name: 'Cidade Inativa', slug: 'cidade-inativa' },
    ])
    .returning({ id: cities.id });
  [cityId, inactiveCityId] = created.map((city) => city.id) as [string, string];
  await repo.upsertMany(cityId, [row('Centro', 'centro'), row('São José', 'sao-jose')]);
  await repo.upsertMany(inactiveCityId, [row('Centro', 'centro')]);
});

afterAll(async () => {
  await t.close();
});

describe('GET /api/v1/cities/:citySlug/neighborhoods', () => {
  it('lista sem login e sem coordenadas, paginando por cursor', async () => {
    const first = await list('cidade-ativa', '?limit=1');
    expect(first.status).toBe(200);
    expect(first.body.data).toHaveLength(1);
    expect(Object.keys(first.body.data[0] ?? {}).sort()).toEqual([
      'id',
      'name',
      'precision',
      'slug',
    ]);
    expect(first.body.meta.page.hasMore).toBe(true);

    const cursor = encodeURIComponent(first.body.meta.page.nextCursor ?? '');
    const second = await list('cidade-ativa', `?limit=1&cursor=${cursor}`);
    expect(second.body.meta.page.hasMore).toBe(false);
    const slugs = [first.body.data[0]?.slug, second.body.data[0]?.slug].sort();
    expect(slugs).toEqual(['centro', 'sao-jose']);
  });

  it('responde 404 para cidade inexistente ou inativa e 422 para cursor inválido', async () => {
    expect((await list('nao-existe')).status).toBe(404);
    expect((await list('cidade-inativa')).status).toBe(404);
    const bad = await list('cidade-ativa', '?cursor=abc');
    expect(bad.status).toBe(422);
    expect(bad.body.error?.code).toBe('validation_failed');
  });
});

describe('carga e geocoding local', () => {
  it('é idempotente por slug e corrige o centroide', async () => {
    await repo.upsertMany(cityId, [row('Centro', 'centro', -22.6)]);
    const rows = await t.db.select().from(neighborhoods).where(eq(neighborhoods.cityId, cityId));
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.slug === 'centro')?.centroidLatitude).toBe(-22.6);
  });

  it('geocodifica pelo nome do bairro e ignora inativos ou desconhecidos', async () => {
    const geocoder = t.app.get(NeighborhoodGeocoder);
    await expect(geocoder.geocode({ cityId, district: 'SÃO JOSÉ' })).resolves.toEqual({
      point: { latitude: -22.59, longitude: -46.53 },
      precision: 'neighborhood',
      source: 'neighborhood_centroid',
      provider: 'local',
    });
    await expect(geocoder.geocode({ cityId, district: 'Outro' })).resolves.toBeNull();
    await t.db
      .update(neighborhoods)
      .set({ isActive: false })
      .where(eq(neighborhoods.cityId, inactiveCityId));
    await expect(
      geocoder.geocode({ cityId: inactiveCityId, district: 'Centro' }),
    ).resolves.toBeNull();
  });
});

describe('constraints', () => {
  it('recusa centroide fora das faixas, precisão exata e auditoria de cidade inexistente', async () => {
    const insert = (values: Partial<typeof neighborhoods.$inferInsert>) =>
      t.db.insert(neighborhoods).values({ ...row('X', 'x'), cityId, ...values });
    await expect(insert({ centroidLatitude: -91 })).rejects.toThrow();
    await expect(insert({ precision: 'exact' })).rejects.toThrow();
    await expect(
      t.db.insert(auditLogs).values({
        actorType: 'system',
        action: 'test_event',
        targetType: 'city',
        targetId: 'x',
        cityId: '00000000-0000-4000-8000-000000000000',
      }),
    ).rejects.toThrow();
  });
});

describe('POST /api/v1/cities/:citySlug/neighborhoods/nearest', () => {
  const nearest = (citySlug: string, body: object) =>
    request(t.app.getHttpServer())
      .post(`/api/v1/cities/${citySlug}/neighborhoods/nearest`)
      .send(body);

  beforeAll(async () => {
    const [gps] = await t.db
      .insert(cities)
      .values({ name: 'Cidade GPS', slug: 'cidade-gps', status: 'active' })
      .returning({ id: cities.id });
    await repo.upsertMany(gps?.id ?? '', [
      row('Centro', 'centro', -22.59),
      row('Zona Rural', 'zona-rural', -22.66),
    ]);
  });

  it('devolve o bairro mais próximo sem login e sem repetir a posição', async () => {
    const response = await nearest('cidade-gps', {
      latitude: -22.5901,
      longitude: -46.5301,
      accuracyM: 25,
    });
    expect(response.status).toBe(200);
    const body = response.body as { data: { neighborhood: { slug: string } | null } };
    expect(body.data.neighborhood?.slug).toBe('centro');
    const text = JSON.stringify(response.body);
    expect(text).not.toContain('-22.5901');
    expect(text).not.toContain('-46.5301');
    expect(text).not.toMatch(/centroid|latitude|longitude/i);
    const rural = await nearest('cidade-gps', {
      latitude: -22.655,
      longitude: -46.53,
      accuracyM: 25,
    });
    expect(
      (rural.body as { data: { neighborhood: { slug: string } | null } }).data.neighborhood?.slug,
    ).toBe('zona-rural');
  });

  it('não grava a posição em lugar nenhum', async () => {
    await nearest('cidade-gps', { latitude: -22.590217, longitude: -46.530219, accuracyM: 25 });
    // O banco é compartilhado com outros arquivos: confere o conteúdo, não a contagem.
    const audit = JSON.stringify(await t.db.select().from(auditLogs));
    expect(audit).not.toContain('22.590217');
    expect(audit).not.toContain('46.530219');
  });

  it('posição imprecisa ou fora da cidade não vira bairro', async () => {
    const vague = await nearest('cidade-gps', {
      latitude: -22.59,
      longitude: -46.53,
      accuracyM: 5_000,
    });
    expect((vague.body as { data: { neighborhood: unknown } }).data.neighborhood).toBeNull();
    const far = await nearest('cidade-gps', {
      latitude: -23.55,
      longitude: -46.63,
      accuracyM: 20,
    });
    expect((far.body as { data: { neighborhood: unknown } }).data.neighborhood).toBeNull();
  });

  it('recusa coordenadas inválidas e cidade inativa ou inexistente', async () => {
    expect(
      (await nearest('cidade-ativa', { latitude: 91, longitude: 0, accuracyM: 10 })).status,
    ).toBe(422);
    expect(
      (await nearest('cidade-ativa', { latitude: 0, longitude: 0, accuracyM: 10, extra: 1 }))
        .status,
    ).toBe(422);
    expect(
      (await nearest('cidade-inativa', { latitude: -22.59, longitude: -46.53, accuracyM: 10 }))
        .status,
    ).toBe(404);
    expect(
      (await nearest('nao-existe', { latitude: -22.59, longitude: -46.53, accuracyM: 10 })).status,
    ).toBe(404);
  });
});
