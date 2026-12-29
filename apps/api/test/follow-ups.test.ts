/** Avisos que dependem do relógio (TASK-045). */
import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { appointments, notifications, plans, subscriptions } from '../src/database/schema/index.js';
import { FollowUpSweep } from '../src/modules/follow-ups/follow-up.sweep.js';
import { toLocalDateTime, zonedToUtc } from '../src/modules/scheduling/zoned-time.js';
import { at, createShop, createShopRefs, dateIn, must, ZONE } from './booking-fixtures.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

const HOUR = 3_600_000;
let t: TestApp;
let refs: ReturnType<typeof createShopRefs> | undefined;

beforeAll(async () => {
  t = await startTestApp();
});
afterAll(async () => {
  await t.close();
});

async function booked(date: string, time: string) {
  refs ??= createShopRefs(t);
  const shop = await createShop(t, await refs);
  const customer = await signUpVerified(t);
  const res = await customer.agent
    .post('/api/v1/appointments')
    .set('idempotency-key', randomUUID())
    .send({
      businessSlug: shop.slug,
      items: [{ itemId: shop.itemId, quantity: 1 }],
      staffId: null,
      startsAt: at(date, time),
      paymentMethod: 'pix',
      notes: null,
    });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  const id = (res.body as { data: { id: string } }).data.id;
  return { shop, customer, id };
}

const noticesOf = async (userId: string, title: string) =>
  t.db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.title, title)));

const run = (now: Date) => t.app.get(FollowUpSweep).run(now);

describe('avisos por tempo', () => {
  it('cobra a baixa 2h depois do fim e, concluído, convida a avaliar uma única vez', async () => {
    const { shop, customer, id } = await booked(dateIn(3), '10:00');
    const now = zonedToUtc(`${dateIn(0)}T12:00`, ZONE);
    await t.db
      .update(appointments)
      .set({
        startsAt: new Date(now.getTime() - 4 * HOUR),
        endsAt: new Date(now.getTime() - 3 * HOUR),
      })
      .where(eq(appointments.id, id));
    await run(now);
    await run(now);
    expect(await noticesOf(shop.owner.userId, 'Atendimento sem baixa')).toHaveLength(1);
    expect(await noticesOf(customer.userId, 'Avalie e ganhe 5 pontos')).toHaveLength(0);

    await t.db
      .update(appointments)
      .set({ status: 'completed', completedAt: new Date(now.getTime() - 3 * HOUR) })
      .where(eq(appointments.id, id));
    await run(now);
    await run(now);
    expect(await noticesOf(customer.userId, 'Avalie e ganhe 5 pontos')).toHaveLength(1);
  });

  it('avisa 3 dias antes o plano que não renova', async () => {
    const account = await signUpVerified(t);
    const [plan] = await t.db.select().from(plans).where(eq(plans.code, 'customer_pro'));
    const now = new Date();
    await t.db.insert(subscriptions).values({
      userId: account.userId,
      planId: must(plan).id,
      audience: 'customer',
      status: 'active',
      source: 'manual_grant',
      startsAt: now,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(now.getTime() + 2 * 24 * HOUR),
      grantedByUserId: account.userId,
      grantReason: 'Teste.',
    });
    await run(now);
    await run(now);
    expect(await noticesOf(account.userId, 'Seu plano está perto de acabar')).toHaveLength(1);
  });

  it('manda uma agenda por dia, às 8h, com a quantidade e o primeiro horário', async () => {
    const date = dateIn(4);
    const { shop, id } = await booked(date, '10:00');
    const agenda = () => noticesOf(shop.owner.userId, 'Hoje você tem 1 atendimento');
    await run(zonedToUtc(`${date}T07:00`, ZONE));
    expect(await agenda()).toHaveLength(0);
    await run(zonedToUtc(`${date}T08:05`, ZONE));
    await run(zonedToUtc(`${date}T08:30`, ZONE));
    const [notice] = await agenda();
    expect(await agenda()).toHaveLength(1);
    const [row] = await t.db.select().from(appointments).where(eq(appointments.id, id));
    expect(must(notice).body).toBe(
      `O primeiro é às ${toLocalDateTime(must(row).startsAt, ZONE).slice(11)}.`,
    );
  });
});
