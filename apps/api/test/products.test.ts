import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { businesses, businessMembers, products } from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Body {
  data: { id: string; status: string; priceMinMinor: number | null };
  error?: { fieldErrors?: { path: string }[] };
}

let t: TestApp;
let owner: Agent;
let other: Agent;
let base: string;
let businessId: string;

const SLUG = 'hidraulica-exemplo-rural';
const input = (patch: Record<string, unknown> = {}) => ({
  name: 'Extensão sob medida',
  description: null,
  categorySlug: 'materiais-eletricos',
  productKind: 'product',
  fulfillmentMode: 'pickup',
  priceType: 'fixed',
  priceMinMinor: 3500,
  priceMaxMinor: null,
  priceNote: null,
  isAvailable: true,
  preparationMinutes: 0,
  minimumLeadTimeMinutes: 0,
  status: 'published',
  ...patch,
});
const found = async () => {
  const res = await owner.get('/api/v1/cities/socorro/businesses');
  const items = (res.body as { data: { slug: string; products: { name: string }[] }[] }).data;
  return items.find((item) => item.slug === SLUG)?.products.map((item) => item.name);
};
const paths = (body: unknown) => (body as Body).error?.fieldErrors?.map((item) => item.path);

beforeAll(async () => {
  t = await startTestApp();
  const session = await signUpVerified(t);
  owner = session.agent;
  other = (await signUpVerified(t)).agent;
  await seedDirectory(t.db, session.userId);
  const [row] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!row) throw new Error('seed business missing');
  businessId = row.id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: session.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  base = `/api/v1/businesses/${businessId}/products`;
});

afterAll(async () => {
  await t.close();
});

describe('produtos do negócio', () => {
  it('só mostra na busca o publicado e disponível; arquivado some', async () => {
    const created = await owner.post(base).send(input({ status: 'draft' }));
    expect(created.status).toBe(201);
    const url = `${base}/${(created.body as Body).data.id}`;
    expect(await found()).toEqual([]);

    await owner
      .put(url)
      .send(input({ isAvailable: false }))
      .expect(200);
    expect(await found()).toEqual([]);

    await owner.put(url).send(input()).expect(200);
    expect(await found()).toEqual(['Extensão sob medida']);

    await owner.delete(url).expect(200);
    expect(await found()).toEqual([]);
    await owner.get(url).expect(404);
  });

  it('valida preço, encomenda, categoria e nome repetido', async () => {
    const preorder = await owner.post(base).send(input({ productKind: 'preorder' }));
    expect([preorder.status, paths(preorder.body)]).toEqual([422, ['minimumLeadTimeMinutes']]);

    const onRequest = await owner.post(base).send(input({ priceType: 'on_request' }));
    expect([onRequest.status, paths(onRequest.body)]).toEqual([422, ['priceMinMinor']]);

    const serviceCategory = await owner.post(base).send(input({ categorySlug: 'eletrica' }));
    expect(paths(serviceCategory.body)).toEqual(['categorySlug']);

    await owner
      .post(base)
      .send(input({ name: 'Tomada' }))
      .expect(201);
    const repeated = await owner.post(base).send(input({ name: 'tomada' }));
    expect(paths(repeated.body)).toEqual(['name']);
  });

  it('o banco recusa sob consulta com valor zero e categoria de serviço', async () => {
    const [row] = await t.db.select().from(products).limit(1);
    if (!row) throw new Error('no product');
    await expect(
      t.db
        .update(products)
        .set({ priceType: 'on_request', priceMinMinor: 0 })
        .where(eq(products.id, row.id)),
    ).rejects.toThrow();
  });

  it('terceiros não veem nem cadastram', async () => {
    await other.get(base).expect(404);
    await other.post(base).send(input()).expect(404);
  });

  it('categorias de produto são listadas à parte', async () => {
    const slugs = async (query: string) => {
      const res = await owner.get(`/api/v1/categories${query}`);
      return (res.body as { data: { slug: string }[] }).data.map((item) => item.slug);
    };
    expect(await slugs('?kind=product')).toContain('materiais-eletricos');
    expect(await slugs('')).not.toContain('materiais-eletricos');
  });

  it('guarda grupos de opções, substitui na edição e recusa regra impossível', async () => {
    const option = (name: string, additionalPriceMinor = 0, isAvailable = true) => ({
      name,
      additionalPriceMinor,
      isAvailable,
    });
    const groups = [
      {
        name: 'Comprimento',
        minSelections: 1,
        maxSelections: 1,
        options: [option('3 metros'), option('5 metros', 1200)],
      },
    ];
    const created = await owner
      .post(base)
      .send(input({ name: 'Extensão com opções', optionGroups: groups }));
    expect(created.status).toBe(201);
    const { data } = created.body as { data: { id: string; optionGroups: unknown } };
    expect(data.optionGroups).toEqual(groups);

    const next = [{ name: 'Cor', minSelections: 0, maxSelections: 1, options: [option('Preta')] }];
    const updated = await owner
      .put(`${base}/${data.id}`)
      .send(input({ name: 'Extensão com opções', optionGroups: next }));
    expect((updated.body as { data: { optionGroups: unknown } }).data.optionGroups).toEqual(next);
    const read = await owner.get(`${base}/${data.id}`);
    expect((read.body as { data: { optionGroups: unknown } }).data.optionGroups).toEqual(next);

    for (const broken of [
      { name: 'Tamanho', minSelections: 2, maxSelections: 1, options: [option('P')] },
      { name: 'Tamanho', minSelections: 0, maxSelections: 2, options: [option('P')] },
      { name: 'Tamanho', minSelections: 1, maxSelections: 1, options: [option('P', 0, false)] },
      { name: 'Tamanho', minSelections: 0, maxSelections: 1, options: [option('P', -1)] },
    ]) {
      const res = await owner.post(base).send(input({ name: 'Outra', optionGroups: [broken] }));
      expect(res.status).toBe(422);
    }
    expect((await other.get(`${base}/${data.id}`)).status).toBe(404);
  });
});
