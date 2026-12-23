/** Conta de cliente ou de profissional, escolhida no cadastro (ADR 0026). */
import type { AdminBusiness, ManagedBusiness, MeResponse } from '@bora-marca/contracts';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { categories, cities, neighborhoods } from '../src/database/schema/index.js';
import { grantRoleDirect, signUpVerified, startTestApp, type TestApp } from './helpers.js';

const dataOf = (res: { body: unknown }): unknown => (res.body as { data: unknown }).data;
const errorOf = (res: { body: unknown }) => (res.body as { error: { code: string } }).error;

let t: TestApp;
beforeAll(async () => {
  t = await startTestApp();
});
afterAll(async () => {
  await t.close();
});

describe('tipo de conta', () => {
  it('guarda a escolha do cadastro e assume cliente quando não há', async () => {
    const customer = await signUpVerified(t);
    const provider = await signUpVerified(t, { accountType: 'professional' });
    const typeOf = async (account: typeof customer) =>
      (dataOf(await account.agent.get('/api/v1/me')) as MeResponse).accountType;
    expect(await typeOf(customer)).toBe('customer');
    expect(await typeOf(provider)).toBe('professional');
  });

  it('o profissional não contrata e o cliente não reivindica', async () => {
    const provider = await signUpVerified(t, { accountType: 'professional' });
    for (const path of ['appointments', 'service-requests', 'open-service-requests', 'orders']) {
      const res = await provider.agent
        .post(`/api/v1/${path}`)
        .set('idempotency-key', randomUUID())
        .send({});
      expect([res.status, errorOf(res).code]).toEqual([403, 'account_type_not_allowed']);
    }
    const favorite = await provider.agent.put(`/api/v1/me/favorites/${randomUUID()}`);
    expect(favorite.status).toBe(403);

    const customer = await signUpVerified(t);
    const claim = await customer.agent.post('/api/v1/profiles/qualquer/claims').send({});
    expect(errorOf(claim).code).toBe('account_type_not_allowed');
  });
});

describe('perfil criado do zero', () => {
  const body = {
    name: 'Oficina Nova do Teste',
    neighborhoodSlug: 'centro',
    phoneE164: '+5519999990000',
  };

  it('nasce pendente, fora do ar, e só aparece depois de aprovado', async () => {
    const citySlug = `cidade-${randomUUID()}`;
    const categorySlug = `categoria-${randomUUID()}`;
    const [city] = await t.db
      .insert(cities)
      .values({
        name: 'Cidade do Cadastro',
        slug: citySlug,
        status: 'active',
        timezone: 'America/Sao_Paulo',
      })
      .returning({ id: cities.id });
    await t.db.insert(neighborhoods).values({
      cityId: city?.id ?? '',
      name: 'Centro',
      slug: 'centro',
      centroidLatitude: -22.59,
      centroidLongitude: -46.53,
      source: 'test',
    });
    await t.db.insert(categories).values({ name: 'Categoria', slug: categorySlug, kind: 'item' });
    const input = { ...body, citySlug, quoteCategorySlugs: [categorySlug] };
    const owner = await signUpVerified(t, { accountType: 'professional' });
    const customer = await signUpVerified(t);
    expect((await customer.agent.post('/api/v1/me/businesses').send(input)).status).toBe(403);

    const created = await owner.agent.post('/api/v1/me/businesses').send(input);
    expect(created.status).toBe(201);
    const business = dataOf(created) as ManagedBusiness;
    expect(business.moderationStatus).toBe('pending');
    expect((await owner.agent.post('/api/v1/me/businesses').send(input)).status).toBe(409);
    const profile = `/api/v1/profiles/${business.slug}/details`;
    expect((await customer.agent.get(profile)).status).toBe(404);

    const moderator = await signUpVerified(t);
    await grantRoleDirect(t, moderator.userId, 'moderator');
    const queue = dataOf(
      await moderator.agent.get('/api/v1/admin/businesses/pending?limit=100'),
    ) as AdminBusiness[];
    expect(queue.map((item) => item.id)).toContain(business.id);
    const decide = () =>
      moderator.agent
        .post(`/api/v1/admin/businesses/${business.id}/decision`)
        .send({ decision: 'approve', reason: 'Cadastro conferido.' });
    expect((await decide()).status).toBe(200);
    expect((await decide()).status).toBe(409);
    expect((await customer.agent.get(profile)).status).toBe(200);
  });
});
