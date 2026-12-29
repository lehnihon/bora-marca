import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { appEvents, appointments } from '../src/database/schema/index.js';
import { at, createShop, createShopRefs, dateIn } from './booking-fixtures.js';
import { createTestDatabase } from './global-setup.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url });
});
afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('evento do atalho do WhatsApp', () => {
  it('registra uma vez, só para o cliente da contratação, e não muda o agendamento', async () => {
    const refs = await createShopRefs(t);
    const s = await createShop(t, refs);
    const customer = await signUpVerified(t);
    const created = await customer.agent
      .post('/api/v1/appointments')
      .set('idempotency-key', randomUUID())
      .send({
        businessSlug: s.slug,
        items: [{ itemId: s.itemId, quantity: 1 }],
        staffId: null,
        startsAt: at(dateIn(4), '09:00'),
        paymentMethod: 'pix',
        notes: null,
      });
    expect(created.status).toBe(201);
    const id = (created.body as { data: { id: string } }).data.id;
    const [before] = await t.db.select().from(appointments).where(eq(appointments.id, id));

    const send = (agent = customer.agent) =>
      agent
        .post('/api/v1/events')
        .send({ event: 'whatsapp_shortcut_opened', subjectType: 'appointment', subjectId: id });
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(200);
    expect(await t.db.select().from(appEvents).where(eq(appEvents.subjectId, id))).toHaveLength(1);

    const [after] = await t.db.select().from(appointments).where(eq(appointments.id, id));
    expect(after).toEqual(before);

    const stranger = await signUpVerified(t);
    expect((await send(stranger.agent)).status).toBe(404);
    const invalid = await customer.agent
      .post('/api/v1/events')
      .send({ event: 'message_delivered', subjectType: 'appointment', subjectId: id });
    expect(invalid.status).toBe(422);
  });
});
