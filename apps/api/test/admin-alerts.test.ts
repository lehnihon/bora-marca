import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { createTestDatabase } from './global-setup.js';
import {
  type Agent,
  grantRoleDirect,
  signUpVerified,
  startTestApp,
  type TestApp,
} from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let admin: Agent;
let moderator: Agent;
let support: Agent;
let customer: Agent;

const modulesOf = (res: { body: unknown }) =>
  (res.body as { data: { items: { module: string; pending: number }[] } }).data.items.map(
    (item) => item.module,
  );

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url });
  for (const [role, assign] of [
    ['admin', (agent: Agent) => (admin = agent)],
    ['moderator', (agent: Agent) => (moderator = agent)],
    ['support_agent', (agent: Agent) => (support = agent)],
  ] as const) {
    const account = await signUpVerified(t);
    await grantRoleDirect(t, account.userId, role);
    assign(account.agent);
  }
  customer = (await signUpVerified(t)).agent;
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('pendências do backoffice', () => {
  it('cada papel vê só as filas que trata, e só contagens', async () => {
    const all = await admin.get('/api/v1/admin/alerts');
    expect(all.status).toBe(200);
    expect(modulesOf(all)).toEqual([
      'claims',
      'profile_requests',
      'review_reports',
      'promotion_reports',
      'disputes',
      'failed_deliveries',
    ]);
    expect(modulesOf(await moderator.get('/api/v1/admin/alerts'))).toEqual([
      'claims',
      'profile_requests',
      'review_reports',
      'promotion_reports',
    ]);
    expect(modulesOf(await support.get('/api/v1/admin/alerts'))).toEqual([
      'disputes',
      'failed_deliveries',
    ]);
    expect(JSON.stringify(all.body)).not.toMatch(/@|title|reason/);
  });

  it('quem não é da equipe não acessa', async () => {
    expect((await customer.get('/api/v1/admin/alerts')).status).toBe(403);
  });
});
