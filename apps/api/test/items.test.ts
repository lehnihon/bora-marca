import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { businesses, businessMembers, items } from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Body {
  data: {
    id: string;
    status: string;
    priceMinMinor: number | null;
    durationMinutes: number | null;
    fulfillmentMode: string | null;
  };
  error?: { fieldErrors?: { path: string }[] };
}

let t: TestApp;
let owner: Agent;
let other: Agent;
let base: string;

const SLUG = 'eletrica-exemplo-norte';
const input = (patch: Record<string, unknown> = {}) => ({
  name: 'Troca de disjuntor',
  description: null,
  categorySlug: 'eletrica',
  action: 'quote',
  fulfillmentMode: 'at_customer',
  priceType: 'fixed',
  priceMinMinor: 9000,
  priceMaxMinor: null,
  priceNote: null,
  durationMinutes: null,
  status: 'published',
  ...patch,
});
const found = async (query = '') => {
  const res = await owner.get(`/api/v1/cities/socorro/businesses${query}`);
  const rows = (res.body as { data: { slug: string; items: { name: string }[] }[] }).data;
  return rows.find((row) => row.slug === SLUG)?.items.map((item) => item.name);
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
  await t.db
    .insert(businessMembers)
    .values({ businessId: row.id, userId: session.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  base = `/api/v1/businesses/${row.id}/items`;
});

afterAll(async () => {
  await t.close();
});

describe('itens do negócio', () => {
  it('rascunho não aparece; publicado aparece e pesa no filtro; arquivado some', async () => {
    const category = '?category=encanamento';
    const item = { name: 'Desentupimento', categorySlug: 'encanamento' };
    const created = await owner.post(base).send(input({ ...item, status: 'draft' }));
    expect(created.status).toBe(201);
    const { id } = (created.body as Body).data;
    expect(await found(category)).toBeUndefined();

    await owner.put(`${base}/${id}`).send(input(item)).expect(200);
    expect(await found(category)).toEqual(['Desentupimento']);

    await owner.delete(`${base}/${id}`).expect(200);
    expect(await found(category)).toBeUndefined();
    await owner.get(`${base}/${id}`).expect(404);
  });

  it('item de pedido não guarda local nem duração; sob consulta fica nulo, nunca zero', async () => {
    const res = await owner.post(base).send(
      input({
        name: 'Extensão sob medida',
        action: 'order',
        durationMinutes: 30,
        priceType: 'on_request',
        priceMinMinor: null,
      }),
    );
    expect(res.status).toBe(201);
    const { data } = res.body as Body;
    expect([data.priceMinMinor, data.durationMinutes, data.fulfillmentMode]).toEqual([
      null,
      null,
      null,
    ]);
    expect(await found('?offer=order')).toContain('Extensão sob medida');
  });

  it('recusa preço, duração, local, categoria, nota e nome inválidos', async () => {
    await owner.post(base).send(input()).expect(201);
    for (const [patch, path] of [
      [{}, 'name'],
      [{ name: 'A1', priceMinMinor: 0 }, 'priceMinMinor'],
      [{ name: 'A2', priceType: 'on_request' }, 'priceMinMinor'],
      [{ name: 'A3', priceType: 'range', priceMaxMinor: 100 }, 'priceMaxMinor'],
      [{ name: 'A4', action: 'book' }, 'durationMinutes'],
      [{ name: 'A5', fulfillmentMode: null }, 'fulfillmentMode'],
      [{ name: 'A6', categorySlug: 'nao-existe' }, 'categorySlug'],
      [{ name: 'A7', priceNote: 'ligue 19 99999-0000' }, 'priceNote'],
    ] as const) {
      const res = await owner.post(base).send(input(patch));
      expect(res.status, path).toBe(422);
      expect(paths(res.body)).toContain(path);
    }
  });

  it('o banco recusa sob consulta com valor zero', async () => {
    const [row] = await t.db.select().from(items).limit(1);
    if (!row) throw new Error('no item');
    await expect(
      t.db
        .update(items)
        .set({ priceType: 'on_request', priceMinMinor: 0 })
        .where(eq(items.id, row.id)),
    ).rejects.toThrow();
  });

  it('quem não administra não lê nem grava', async () => {
    await other.get(base).expect(404);
    await other
      .post(base)
      .send(input({ name: 'Intruso' }))
      .expect(404);
    expect(await t.db.select().from(items).where(eq(items.name, 'Intruso'))).toEqual([]);
  });
});
