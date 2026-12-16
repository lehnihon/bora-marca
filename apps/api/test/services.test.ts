import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { businesses, businessMembers, services } from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Body {
  data: { id: string; status: string; priceMinMinor: number | null };
  error?: { fieldErrors?: { path: string }[] };
}

let t: TestApp;
let owner: Agent;
let base: string;

const SLUG = 'eletrica-exemplo-norte';
const input = (patch: Record<string, unknown> = {}) => ({
  name: 'Troca de disjuntor',
  description: null,
  categorySlug: 'eletrica',
  bookingMode: 'on_demand',
  fulfillmentMode: 'at_customer',
  priceType: 'fixed',
  priceMinMinor: 9000,
  priceMaxMinor: null,
  priceNote: null,
  durationMinutes: null,
  status: 'published',
  ...patch,
});
const found = async (category: string) => {
  const res = await owner.get(`/api/v1/cities/socorro/businesses?category=${category}`);
  const items = (res.body as { data: { slug: string; services: { name: string }[] }[] }).data;
  return items.find((item) => item.slug === SLUG)?.services.map((item) => item.name);
};

beforeAll(async () => {
  t = await startTestApp();
  const session = await signUpVerified(t);
  owner = session.agent;
  await seedDirectory(t.db, session.userId);
  const [row] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!row) throw new Error('seed business missing');
  await t.db
    .insert(businessMembers)
    .values({ businessId: row.id, userId: session.userId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
  base = `/api/v1/businesses/${row.id}/services`;
});

afterAll(async () => {
  await t.close();
});

describe('serviços do negócio', () => {
  it('rascunho não aparece; publicado aparece e pesa no filtro; arquivado some', async () => {
    const created = await owner
      .post(base)
      .send(input({ name: 'Desentupimento', categorySlug: 'encanamento', status: 'draft' }));
    expect(created.status).toBe(201);
    const { id } = (created.body as Body).data;
    expect(await found('encanamento')).toBeUndefined();

    const published = input({ name: 'Desentupimento', categorySlug: 'encanamento' });
    expect((await owner.put(`${base}/${id}`).send(published)).status).toBe(200);
    expect(await found('encanamento')).toEqual(['Desentupimento']);

    expect((await owner.delete(`${base}/${id}`)).status).toBe(200);
    expect(await found('encanamento')).toBeUndefined();
    expect((await owner.get(`${base}/${id}`)).status).toBe(404);
  });

  it('preço sob consulta fica nulo, nunca zero', async () => {
    const res = await owner
      .post(base)
      .send(input({ name: 'Projeto', priceType: 'on_request', priceMinMinor: null }));
    expect(res.status).toBe(201);
    expect((res.body as Body).data.priceMinMinor).toBeNull();
  });

  it('recusa preço, duração, categoria, nota e nome inválidos', async () => {
    expect((await owner.post(base).send(input())).status).toBe(201);
    for (const [patch, path] of [
      [{}, 'name'],
      [{ name: 'A1', priceMinMinor: 0 }, 'priceMinMinor'],
      [{ name: 'A2', priceType: 'on_request' }, 'priceMinMinor'],
      [{ name: 'A3', priceType: 'range', priceMaxMinor: 100 }, 'priceMaxMinor'],
      [{ name: 'A4', bookingMode: 'scheduled' }, 'durationMinutes'],
      [{ name: 'A5', categorySlug: 'nao-existe' }, 'categorySlug'],
      [{ name: 'A6', priceNote: 'ligue 19 99999-0000' }, 'priceNote'],
    ] as const) {
      const res = await owner.post(base).send(input(patch));
      expect(res.status, path).toBe(422);
      expect((res.body as Body).error?.fieldErrors?.map((item) => item.path)).toContain(path);
    }
  });

  it('quem não administra não lê nem grava', async () => {
    const { agent } = await signUpVerified(t);
    expect((await agent.get(base)).status).toBe(404);
    expect((await agent.post(base).send(input({ name: 'Intruso' }))).status).toBe(404);
    const rows = await t.db.select().from(services).where(eq(services.name, 'Intruso'));
    expect(rows).toEqual([]);
  });
});
