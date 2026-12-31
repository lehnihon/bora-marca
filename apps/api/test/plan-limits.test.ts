import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessMembers,
  cities,
  plans,
  subscriptions,
} from '../src/database/schema/index.js';
import { EntitlementService } from '../src/modules/plans/entitlement.service.js';
import { createTestDatabase } from './global-setup.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let cityId: string;

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const [city] = await t.db
    .insert(cities)
    .values({ name: 'Cidade dos Planos', slug: 'cidade-dos-planos', status: 'active' })
    .returning({ id: cities.id });
  if (!city) throw new Error('city not created');
  cityId = city.id;
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

async function own(userId: string, slug: string) {
  const [business] = await t.db
    .insert(businesses)
    .values({ cityId, slug, name: slug, claimState: 'claimed', moderationStatus: 'approved' })
    .returning({ id: businesses.id });
  if (!business) throw new Error('business not created');
  await t.db
    .insert(businessMembers)
    .values({ businessId: business.id, userId, role: 'owner', status: 'active' });
  return business.id;
}

async function subscribe(userId: string, code: string, businessId: string) {
  const [plan] = await t.db.select().from(plans).where(eq(plans.code, code));
  if (!plan) throw new Error('plan missing');
  const now = new Date();
  await t.db.insert(subscriptions).values({
    userId,
    planId: plan.id,
    audience: plan.audience,
    businessId,
    status: 'comped',
    source: 'manual_grant',
    startsAt: now,
    currentPeriodStart: now,
    currentPeriodEnd: new Date(now.getTime() + 30 * 86_400_000),
  });
}

const canAdd = (userId: string) =>
  t.db.transaction((tx) => t.app.get(EntitlementService).assertCanAddBusiness(userId, tx));

describe('limite de negócios por plano', () => {
  it('gratuito e Plus param em 1; o Plus 3 vai a 3 e cobre todos', async () => {
    const owner = await signUpVerified(t, { accountType: 'professional' });
    await expect(canAdd(owner.userId)).resolves.toBeUndefined();
    const first = await own(owner.userId, 'plano-um');
    await expect(canAdd(owner.userId)).rejects.toThrow(/1 negócio/);

    const plus = await signUpVerified(t, { accountType: 'professional' });
    const only = await own(plus.userId, 'plus-um');
    await subscribe(plus.userId, 'professional_plus', only);
    await expect(canAdd(plus.userId)).rejects.toThrow();

    await subscribe(owner.userId, 'professional_multi', first);
    await expect(canAdd(owner.userId)).resolves.toBeUndefined();
    const second = await own(owner.userId, 'plano-dois');
    const third = await own(owner.userId, 'plano-tres');
    await expect(canAdd(owner.userId)).rejects.toThrow(/3 negócios/);

    const service = t.app.get(EntitlementService);
    const paid = await service.professionalAmong([first, second, third, only]);
    expect([...paid].sort()).toEqual([first, second, third, only].sort());
    // Um quarto negócio, que sobrou de antes, não entra na cobertura.
    const fourth = await own(owner.userId, 'plano-quatro');
    expect(await service.isProfessional(fourth)).toBe(false);
  });
});
