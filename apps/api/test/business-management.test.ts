import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { auditLogs, businesses, businessMembers } from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

interface Business {
  id: string;
  slug: string;
  name: string;
  version: number;
  quoteCategorySlugs: string[];
}

let t: TestApp;
let owner: Agent;
let ownerId: string;
let businessId: string;

const SLUG = 'eletrica-exemplo-central';

const read = async (agent: Agent = owner) => {
  const res = await agent.get(`/api/v1/businesses/${businessId}/management`);
  return { status: res.status, business: (res.body as { data: Business }).data };
};
const update = async (patch: Record<string, unknown> = {}, agent: Agent = owner) => {
  const { business } = await read();
  return agent.patch(`/api/v1/businesses/${businessId}`).send({
    version: business.version,
    name: business.name,
    description: null,
    phoneE164: null,
    quoteCategorySlugs: business.quoteCategorySlugs,
    ...patch,
  });
};
const searchSlugs = async (category: string) => {
  const res = await owner.get(`/api/v1/cities/socorro/businesses?category=${category}`);
  return (res.body as { data: { slug: string }[] }).data.map((item) => item.slug);
};

async function member(role: 'manager' | 'staff', status: 'active' | 'suspended' = 'active') {
  const { agent, userId } = await signUpVerified(t);
  await t.db.insert(businessMembers).values({ businessId, userId, role, status });
  return agent;
}

beforeAll(async () => {
  t = await startTestApp();
  ({ agent: owner, userId: ownerId } = await signUpVerified(t));
  await seedDirectory(t.db, ownerId);
  // O seed é idempotente: o negócio pode já existir de outro arquivo de teste, com outro dono.
  const [row] = await t.db.select().from(businesses).where(eq(businesses.slug, SLUG));
  if (!row) throw new Error('seed business missing');
  businessId = row.id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: ownerId, role: 'owner', status: 'active' })
    .onConflictDoNothing();
});

afterAll(async () => {
  await t.close();
});

describe('gestão do próprio negócio', () => {
  it('exige sessão', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/v1/me/businesses');
    expect(res.status).toBe(401);
  });

  it('lista só os negócios que a conta administra', async () => {
    const mine = await owner.get('/api/v1/me/businesses');
    expect((mine.body as { data: Business[] }).data.map((item) => item.slug)).toContain(SLUG);
    const { agent } = await signUpVerified(t);
    expect(((await agent.get('/api/v1/me/businesses')).body as { data: unknown[] }).data).toEqual(
      [],
    );
  });

  it('quem não administra recebe 404, inclusive staff e vínculo suspenso', async () => {
    const stranger = (await signUpVerified(t)).agent;
    for (const agent of [stranger, await member('staff'), await member('manager', 'suspended')]) {
      expect((await read(agent)).status).toBe(404);
      expect((await update({ name: 'Invasão' }, agent)).status).toBe(404);
    }
    expect((await read()).business.name).not.toBe('Invasão');
  });

  it('manager edita; a busca reflete as categorias e a mudança é auditada', async () => {
    const manager = await member('manager');
    const res = await update(
      { name: 'Elétrica Renomeada', quoteCategorySlugs: ['encanamento'] },
      manager,
    );
    expect(res.status).toBe(200);
    expect((res.body as { data: Business }).data.quoteCategorySlugs).toEqual(['encanamento']);
    expect(await searchSlugs('encanamento')).toContain(SLUG);
    expect(await searchSlugs('eletrica')).not.toContain(SLUG);

    const audited = await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, businessId));
    expect(audited.map((row) => row.action)).toContain('business_updated');

    // Voltar à categoria antiga reativa o vínculo existente.
    expect((await update({ quoteCategorySlugs: ['eletrica'] })).status).toBe(200);
    expect(await searchSlugs('eletrica')).toContain(SLUG);
  });

  it('recusa versão antiga sem gravar nada', async () => {
    const before = (await read()).business;
    const res = await update({ version: before.version + 5, name: 'Sobrescrita' });
    expect(res.status).toBe(409);
    expect((await read()).business).toEqual(before);
  });

  it('valida categoria, nome e telefone', async () => {
    for (const patch of [
      { quoteCategorySlugs: ['nao-existe'] },
      { quoteCategorySlugs: [] },
      { name: ' ' },
      { phoneE164: '11999999999' },
    ]) {
      expect((await update(patch)).status, JSON.stringify(patch)).toBe(422);
    }
  });
});
