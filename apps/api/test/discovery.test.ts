import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessLocations,
  businessQuoteCategories,
  businessServiceAreas,
  categories,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Body {
  data: { slug: string; distanceBucket: string | null }[];
  meta: { page: { hasMore: boolean; nextCursor: string | null } };
  error?: { code: string };
}

let t: TestApp;
let agent: Agent;
let ownerId: string;

const search = async (query = '', city = 'socorro') => {
  const res = await agent.get(`/api/v1/cities/${city}/businesses${query}`);
  return { status: res.status, body: res.body as Body };
};
const slugs = async (query = '') => (await search(query)).body.data.map((item) => item.slug);

async function idOf(slug: string): Promise<string> {
  const [row] = await t.db.select().from(businesses).where(eq(businesses.slug, slug));
  if (!row) throw new Error(`missing ${slug}`);
  return row.id;
}

const CENTRAL = 'eletrica-exemplo-central';
const NORTH = 'eletrica-exemplo-norte';
const RURAL = 'hidraulica-exemplo-rural';
const UNCLAIMED = 'pintor-exemplo-sem-dono';

let database: Awaited<ReturnType<typeof createTestDatabase>>;

beforeAll(async () => {
  // Banco próprio: estes casos conferem listas exatas dos dados de exemplo, que outros testes alteram.
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url });
  ({ agent, userId: ownerId } = await signUpVerified(t));
  await seedDirectory(t.db, ownerId);
  // Reexecutar não duplica nada.
  await seedDirectory(t.db, ownerId);
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('GET /api/v1/cities/:citySlug/businesses', () => {
  it('exige sessão', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/v1/cities/socorro/businesses');
    expect(res.status).toBe(401);
  });

  it('busca por texto no nome e nas categorias, sem acento', async () => {
    await expect(slugs('?q=hidraulica')).resolves.toEqual([RURAL]);
    await expect(slugs('?q=ENCANAMENTO')).resolves.toEqual([RURAL]);
    expect((await slugs('?q=reformas')).sort()).toEqual([CENTRAL, NORTH, RURAL, UNCLAIMED]);
    await expect(slugs('?q=jardinagem')).resolves.toEqual([]);
    await expect(slugs('?q=eletrica&neighborhood=lavras-de-baixo')).resolves.toEqual([
      NORTH,
      CENTRAL,
    ]);
    expect((await search('?q=a')).status).toBe(422);
  });

  it('perfil sem responsável só aparece na busca por categoria e tem página mínima', async () => {
    await expect(slugs()).resolves.not.toContain(UNCLAIMED);
    await expect(slugs('?category=reformas')).resolves.toContain(UNCLAIMED);

    const page = await request(t.app.getHttpServer()).get(`/api/v1/profiles/${UNCLAIMED}`);
    expect(page.status).toBe(200);
    expect(JSON.stringify(page.body)).not.toMatch(/phone|latitude|items/);
    // Sem responsável não há contato nem o que contratar: a busca não traz item e o atalho não existe.
    const found = (await search('?category=reformas')).body.data as unknown as {
      slug: string;
      unclaimed: boolean;
      hasWhatsapp: boolean;
      items: unknown[];
    }[];
    expect(found.find((item) => item.slug === UNCLAIMED)).toMatchObject({
      unclaimed: true,
      hasWhatsapp: false,
      items: [],
    });
    expect((await agent.get(`/api/v1/profiles/${UNCLAIMED}/whatsapp`)).status).toBe(404);
    const claimed = await request(t.app.getHttpServer()).get(`/api/v1/profiles/${CENTRAL}`);
    expect(claimed.status).toBe(404);
  });

  it('o bairro escolhido muda a ordem e mostra a faixa de distância', async () => {
    const central = await search('?category=eletrica&neighborhood=centro');
    expect(central.body.data.map((item) => [item.slug, item.distanceBucket])).toEqual([
      [CENTRAL, 'under_1km'],
      [NORTH, '5_to_10km'],
    ]);
    await expect(slugs('?category=eletrica&neighborhood=lavras-de-baixo')).resolves.toEqual([
      NORTH,
      CENTRAL,
    ]);
  });

  it('a origem do cliente mostra a faixa sem filtrar quem aparece', async () => {
    const near = await search('?from=centro');
    expect(near.body.data).toHaveLength(3);
    expect(near.body.data.find((item) => item.slug === CENTRAL)?.distanceBucket).toBe('under_1km');
    await expect(slugs('?category=eletrica&from=lavras-de-baixo')).resolves.toEqual([
      NORTH,
      CENTRAL,
    ]);
    expect(JSON.stringify(near.body)).not.toMatch(/latitude|longitude|-46\.|-22\./);
  });

  it('o perfil logado mostra a faixa a partir da origem', async () => {
    const path = `/api/v1/profiles/${CENTRAL}/details`;
    const near = await agent.get(`${path}?from=centro`).expect(200);
    expect(near.body).toMatchObject({ data: { distanceBucket: 'under_1km' } });
    const none = await agent.get(path).expect(200);
    expect(none.body).toMatchObject({ data: { distanceBucket: null } });
  });

  it('origem desconhecida é ignorada, sem erro', async () => {
    const res = await search('?from=nenhum');
    expect(res.status).toBe(200);
    expect(res.body.data.every((item) => item.distanceBucket === null)).toBe(true);
  });

  it('sem bairro não inventa distância e não devolve coordenadas', async () => {
    const res = await search();
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.every((item) => item.distanceBucket === null)).toBe(true);
    // Sem reivindicação aprovada nem plano, não há selo.
    expect(res.body).toMatchObject({
      data: [{ verified: false, professional: false }, {}, {}],
    });
    expect(JSON.stringify(res.body)).not.toMatch(/latitude|longitude|-46\.|-22\./);
  });

  it('inclui subcategorias, pagina por cursor e isola a cidade', async () => {
    await expect(slugs('?category=reformas')).resolves.toHaveLength(4);
    await expect(slugs('?category=encanamento')).resolves.toEqual([RURAL]);

    const seen: string[] = [];
    let cursor = '';
    for (let page = 0; page < 3; page += 1) {
      const res = await search(`?limit=1&neighborhood=lavras-de-cima${cursor}`);
      seen.push(...res.body.data.map((item) => item.slug));
      cursor = `&cursor=${res.body.meta.page.nextCursor ?? ''}`;
      expect(res.body.meta.page.hasMore).toBe(page < 2);
    }
    expect(new Set(seen).size).toBe(3);
    expect(seen[0]).toBe(RURAL);

    expect((await search('', 'cidade-de-teste')).body.data.map((item) => item.slug)).toEqual([
      'eletrica-exemplo-outra-cidade',
    ]);
  });

  it('responde 422 para bairro, categoria ou cursor desconhecidos e 404 para cidade', async () => {
    for (const query of ['?neighborhood=nenhum', '?category=nenhuma', '?cursor=abc']) {
      const res = await search(query);
      expect(res.status).toBe(422);
      expect(res.body.error?.code).toBe('validation_failed');
    }
    expect((await search('', 'nenhuma')).status).toBe(404);
  });

  it('filtra pela área atendida', async () => {
    await t.db.insert(businessServiceAreas).values({
      businessId: await idOf(CENTRAL),
      areaKind: 'radius',
      centerLatitude: -22.591436,
      centerLongitude: -46.529088,
      radiusM: 1_000,
    });
    await expect(slugs('?category=eletrica&neighborhood=lavras-de-baixo')).resolves.toEqual([
      NORTH,
    ]);
    await expect(slugs('?category=eletrica')).resolves.toHaveLength(2);
  });

  it('esconde o que não é publicável', async () => {
    for (const change of [
      { moderationStatus: 'suspended' as const },
      { claimState: 'unclaimed' as const },
      { publicSourceOptOutAt: new Date() },
      { deletedAt: new Date() },
    ]) {
      const id = await idOf(RURAL);
      await t.db.update(businesses).set(change).where(eq(businesses.id, id));
      await expect(slugs('?category=encanamento')).resolves.toEqual([]);
      await t.db
        .update(businesses)
        .set({
          moderationStatus: 'approved',
          claimState: 'claimed',
          publicSourceOptOutAt: null,
          deletedAt: null,
        })
        .where(eq(businesses.id, id));
    }
  });
});

describe('constraints de negócios no PostgreSQL', () => {
  it('recusa categoria do tipo errado, área misturada e unidade de outro negócio', async () => {
    const businessId = await idOf(NORTH);
    const [wrong] = await t.db
      .insert(categories)
      .values({ kind: 'business', name: 'Ramo', slug: 'ramo' })
      .returning({ id: categories.id });
    await expect(
      t.db.insert(businessQuoteCategories).values({ businessId, categoryId: wrong?.id ?? '' }),
    ).rejects.toThrow();

    const [other] = await t.db
      .select()
      .from(businessLocations)
      .where(eq(businessLocations.businessId, await idOf(CENTRAL)));
    const area = {
      businessId,
      areaKind: 'radius' as const,
      centerLatitude: -22.591436,
      centerLongitude: -46.529088,
      radiusM: 500,
    };
    await expect(
      t.db.insert(businessServiceAreas).values({ ...area, locationId: other?.id ?? null }),
    ).rejects.toThrow();
    await expect(
      t.db.insert(businessServiceAreas).values({ ...area, radiusM: 0 }),
    ).rejects.toThrow();
    await expect(
      t.db.insert(businessLocations).values({ businessId, name: 'Sem longitude', latitude: -22.5 }),
    ).rejects.toThrow();
  });
});

describe('referências da busca', () => {
  const list = async (path: string) => {
    const res = await request(t.app.getHttpServer()).get(path);
    return { status: res.status, body: res.body as { data: Record<string, unknown>[] } };
  };

  it('lista cidades ativas na ordem de cadastro, sem sessão', async () => {
    const res = await list('/api/v1/cities');
    expect(res.status).toBe(200);
    // `claims.test.ts` cria uma cidade ativa própria no mesmo banco.
    const seeded = res.body.data
      .map((city) => String(city['slug']))
      .filter((slug) => !slug.startsWith('claims-'));
    expect(seeded).toEqual(['socorro', 'cidade-de-teste']);
  });

  it('lista categorias de serviço com a categoria-mãe', async () => {
    const res = await list('/api/v1/categories');
    expect(res.status).toBe(200);
    const parents = new Map(res.body.data.map((item) => [item['slug'], item['parentSlug']]));
    expect(parents.get('reformas')).toBeNull();
    expect(parents.get('eletrica')).toBe('reformas');
  });

  it('pagina por cursor e recusa cursor inválido', async () => {
    expect((await list('/api/v1/categories?limit=1')).body.data).toHaveLength(1);
    expect((await list('/api/v1/cities?cursor=abc')).status).toBe(422);
  });

  it('filtra por tipo e preço sem tratar sob consulta como zero', async () => {
    const slugs = async (query: string) => {
      const res = await agent.get(`/api/v1/cities/socorro/businesses?limit=50&${query}`);
      expect(res.status).toBe(200);
      return (res.body as Body).data.map((item) => item.slug);
    };
    const everyone = await slugs('');
    // Os exemplos não publicam itens: todos valem como orçamento sob consulta.
    expect(await slugs('offer=quote')).toEqual(everyone);
    expect(await slugs('price=on_request')).toEqual(everyone);
    expect(await slugs('price=informed')).toEqual([]);
    expect(await slugs('offer=order')).toEqual([]);
    const bad = await agent.get('/api/v1/cities/socorro/businesses?price=zero');
    expect(bad.status).toBe(422);
  });

  it('não leva perfis, filtros nem bairros de uma cidade para a outra', async () => {
    const all = async (city: string) => {
      const res = await agent.get(`/api/v1/cities/${city}/businesses?limit=50`);
      return (res.body as Body).data.map((item) => item.slug);
    };
    const [socorro, teste] = [await all('socorro'), await all('cidade-de-teste')];
    expect(socorro.length).toBeGreaterThan(0);
    expect(teste.length).toBeGreaterThan(0);
    expect(socorro.filter((slug) => teste.includes(slug))).toEqual([]);
    const foreign = await agent.get(
      '/api/v1/cities/cidade-de-teste/businesses?neighborhood=centro',
    );
    expect(foreign.status).toBe(422);
  });
});
