import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { adminRoleAssignments, auditLogs } from '../src/database/schema/index.js';
import { createTestDatabase } from './global-setup.js';
import { type Agent, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let admin: Agent;
let moderator: Agent;

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const data = <T>(res: { body: unknown }) => (res.body as { data: T }).data;
interface Entry {
  id: string;
  slug: string;
  active: boolean;
}
interface Directory {
  cities: Entry[];
  categories: Entry[];
}

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  for (const role of ['admin', 'moderator'] as const) {
    const staff = await signUpVerified(t);
    await t.db.insert(adminRoleAssignments).values({ userId: staff.userId, role });
    if (role === 'admin') admin = staff.agent;
    else moderator = staff.agent;
  }
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('cidades e categorias no backoffice', () => {
  it('só a administração gerencia; cidade nasce inativa e a mudança fica auditada', async () => {
    expect((await moderator.get('/api/v1/admin/directory')).status).toBe(403);
    const city = { name: 'Cidade Nova', slug: 'cidade-nova', stateCode: 'SP' };
    expect((await moderator.post('/api/v1/admin/cities').send(city)).status).toBe(403);
    const created = data<Entry>(await admin.post('/api/v1/admin/cities').send(city).expect(201));
    expect(created.active).toBe(false);
    expect((await admin.post('/api/v1/admin/cities').send(city)).status).toBe(422);
    const publicCities = async () =>
      data<Entry[]>(await admin.get('/api/v1/cities')).map((item) => item.slug);
    expect(await publicCities()).not.toContain('cidade-nova');
    await admin
      .patch(`/api/v1/admin/cities/${created.id}`)
      .send({ name: 'Cidade Nova', active: true })
      .expect(200);
    expect(await publicCities()).toContain('cidade-nova');
    const actions = await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, created.id));
    expect(actions.map((row) => row.action).sort()).toEqual(['city_created', 'city_updated']);
  });

  it('subcategoria só sob categoria principal do mesmo tipo; desativar tira das escolhas', async () => {
    const create = (body: object) =>
      admin.post('/api/v1/admin/categories').send({ parentId: null, ...body });
    const root = data<Entry>(
      await create({ kind: 'service', name: 'Jardim', slug: 'jardim' }).expect(201),
    );
    const child = data<Entry>(
      await create({ kind: 'service', name: 'Poda', slug: 'poda', parentId: root.id }).expect(201),
    );
    for (const body of [
      { kind: 'service', name: 'Neta', slug: 'neta', parentId: child.id },
      { kind: 'product', name: 'Outra', slug: 'outra', parentId: root.id },
      { kind: 'service', name: 'Repetida', slug: 'poda' },
      { kind: 'service', name: 'Ruim', slug: 'Com Espaço' },
    ]) {
      expect((await create(body)).status).toBe(422);
    }
    const offered = async () =>
      data<Entry[]>(await admin.get('/api/v1/categories?kind=service')).map((item) => item.slug);
    expect(await offered()).toContain('poda');
    await admin
      .patch(`/api/v1/admin/categories/${child.id}`)
      .send({ name: 'Poda', active: false })
      .expect(200);
    expect(await offered()).not.toContain('poda');
    const directory = data<Directory>(await admin.get('/api/v1/admin/directory'));
    expect(directory.categories.find((item) => item.id === child.id)?.active).toBe(false);
  });
});
