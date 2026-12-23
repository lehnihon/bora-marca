import { randomUUID } from 'node:crypto';

import type { NotificationItem, UnreadCount } from '@bora-marca/contracts';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { notifications } from '../src/database/schema/index.js';
import { createTestDatabase } from './global-setup.js';
import { signUpVerified, startTestApp, type TestApp } from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- o tipo vem de quem chama
const dataOf = <T>(res: { body: unknown }) => (res.body as { data: T }).data;

async function alert(userId: string, title: string, scheduledFor = new Date(Date.now() - 1000)) {
  const [row] = await t.db
    .insert(notifications)
    .values({
      userId,
      notificationType: 'service_request_update',
      isCritical: false,
      title,
      body: 'Corpo',
      data: {},
      deduplicationKey: randomUUID(),
      scheduledFor,
    })
    .returning({ id: notifications.id });
  return row?.id ?? '';
}

const inbox = '/api/v1/me/notifications';

describe('caixa de avisos', () => {
  it('conta o que não foi lido, marca um e marca todos', async () => {
    const me = await signUpVerified(t);
    const first = await alert(me.userId, 'Primeiro');
    await alert(me.userId, 'Segundo');
    await alert(me.userId, 'Ainda não chegou', new Date(Date.now() + 3_600_000));
    const count = async () =>
      dataOf<UnreadCount>(await me.agent.get(`${inbox}/unread-count`)).count;
    expect(await count()).toBe(2);

    await me.agent.post(`${inbox}/${first}/read`).expect(200);
    await me.agent.post(`${inbox}/${first}/read`).expect(200);
    expect(await count()).toBe(1);
    const unread = dataOf<NotificationItem[]>(await me.agent.get(`${inbox}?unread=true`));
    expect(unread.map((item) => item.title)).toEqual(['Segundo']);
    const all = dataOf<NotificationItem[]>(await me.agent.get(inbox));
    expect(all.find((item) => item.id === first)?.readAt).not.toBeNull();

    await me.agent.post(`${inbox}/read-all`).expect(200);
    expect(await count()).toBe(0);
  });

  it('não deixa ler o aviso de outra pessoa', async () => {
    const [owner, other] = [await signUpVerified(t), await signUpVerified(t)];
    const id = await alert(owner.userId, 'Só do dono');
    await other.agent.post(`${inbox}/${id}/read`).expect(404);
    await other.agent.post(`${inbox}/read-all`).expect(200);
    expect(dataOf<UnreadCount>(await owner.agent.get(`${inbox}/unread-count`)).count).toBe(1);
  });
});

describe('data do aviso', () => {
  it('ordena e mostra quando o aviso passou a valer, não quando foi criado', async () => {
    const me = await signUpVerified(t);
    const later = new Date(Date.now() - 1000);
    const earlier = new Date(Date.now() - 86_400_000);
    await alert(me.userId, 'Lembrete programado antes', later);
    await alert(me.userId, 'Aviso de ontem', earlier);
    const items = dataOf<NotificationItem[]>(await me.agent.get(inbox));
    expect(items.map((item) => item.title)).toEqual([
      'Lembrete programado antes',
      'Aviso de ontem',
    ]);
    expect(items[0]?.createdAt).toBe(later.toISOString());
  });
});
