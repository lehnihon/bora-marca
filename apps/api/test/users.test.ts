import { randomUUID } from 'node:crypto';

import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { userConsents } from '../src/database/schema/index.js';
import { grantRoleDirect, signUpVerified, startTestApp, type TestApp } from './helpers.js';

let t: TestApp;
beforeAll(async () => {
  t = await startTestApp();
});
afterAll(async () => {
  await t.close();
});

describe('perfil', () => {
  it('atualiza o próprio perfil com valores canônicos', async () => {
    const { agent } = await signUpVerified(t);
    const res = await agent.patch('/api/v1/me/profile').send({
      displayName: 'Bruna',
      phoneE164: '+5519999990000',
      timezone: 'America/Manaus',
      quietHoursStartLocal: '22:00',
      quietHoursEndLocal: '07:30',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      meta: { requestId: res.headers['x-request-id'] },
    });
    expect((res.body as { data: unknown }).data).toMatchObject({
      displayName: 'Bruna',
      phoneE164: '+5519999990000',
      timezone: 'America/Manaus',
      quietHoursStartLocal: '22:00',
      quietHoursEndLocal: '07:30',
    });
  });

  it('responde 422 com fieldErrors endereçáveis e sem detalhes internos', async () => {
    const { agent } = await signUpVerified(t);
    const res = await agent
      .patch('/api/v1/me/profile')
      .send({ phoneE164: '(19) 99999-0000', timezone: '+03:00', quietHoursStartLocal: '25:00' });
    expect(res.status).toBe(422);
    const body = res.body as {
      error: { code: string; requestId: string; fieldErrors: { path: string }[] };
    };
    expect(body.error.code).toBe('validation_failed');
    expect(body.error.requestId).toBe(res.headers['x-request-id']);
    expect(body.error.fieldErrors.map((f) => f.path).sort()).toEqual([
      'phoneE164',
      'quietHoursStartLocal',
      'timezone',
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/stack|node_modules|drizzle|postgres/i);
  });

  it('recusa campo desconhecido, corpo vazio e horário silencioso com início igual ao fim', async () => {
    const { agent } = await signUpVerified(t);
    expect((await agent.patch('/api/v1/me/profile').send({ role: 'admin' })).status).toBe(422);
    expect((await agent.patch('/api/v1/me/profile').send({})).status).toBe(422);
    await agent.patch('/api/v1/me/profile').send({ quietHoursStartLocal: '21:00' });
    const same = await agent.patch('/api/v1/me/profile').send({ quietHoursEndLocal: '21:00' });
    expect(same.status).toBe(422);
    expect(same.body).toMatchObject({ error: { fieldErrors: [{ path: 'quietHoursEndLocal' }] } });
  });

  it('nega o perfil de outro cliente (mesmo papel) mesmo trocando o id na URL', async () => {
    const alice = await signUpVerified(t, { name: 'Alice' });
    const bob = await signUpVerified(t, { name: 'Bob' });

    expect((await alice.agent.get(`/api/v1/users/${alice.userId}/profile`)).status).toBe(200);
    const cross = await alice.agent.get(`/api/v1/users/${bob.userId}/profile`);
    expect(cross.status).toBe(404);
    const missing = await alice.agent.get('/api/v1/users/nao-existe/profile');
    expect(missing.status).toBe(404);
    expect(cross.body).toMatchObject({ error: { code: 'not_found' } });
    expect((cross.body as { error: { message: string } }).error.message).toBe(
      (missing.body as { error: { message: string } }).error.message,
    );
  });

  it('suporte consegue ler o perfil de outro usuário; moderador não', async () => {
    const support = await signUpVerified(t);
    const moderator = await signUpVerified(t);
    const target = await signUpVerified(t);
    await grantRoleDirect(t, support.userId, 'support_agent');
    await grantRoleDirect(t, moderator.userId, 'moderator');
    expect((await support.agent.get(`/api/v1/users/${target.userId}/profile`)).status).toBe(200);
    expect((await moderator.agent.get(`/api/v1/users/${target.userId}/profile`)).status).toBe(404);
  });

  it('a mesma conta é cliente e acumula papel administrativo sem trocar de conta', async () => {
    const { agent, userId } = await signUpVerified(t);
    await grantRoleDirect(t, userId, 'moderator');
    const me = await agent.get('/api/v1/me');
    expect(me.body).toMatchObject({
      data: { capabilities: { customer: true, adminRoles: ['moderator'] } },
    });
  });
});

describe('consentimentos', () => {
  const payload = {
    consentType: 'terms_of_service',
    documentVersion: '2026-12',
    event: 'granted',
    source: 'web',
  } as const;

  it('exige Idempotency-Key', async () => {
    const { agent } = await signUpVerified(t);
    const res = await agent.post('/api/v1/me/consents').send(payload);
    expect(res.status).toBe(422);
  });

  it('é idempotente: mesma chave e conteúdo devolvem o evento original; outro conteúdo é 409', async () => {
    const { agent, userId } = await signUpVerified(t);
    const key = randomUUID();
    const first = await agent.post('/api/v1/me/consents').set('Idempotency-Key', key).send(payload);
    expect(first.status).toBe(201);
    const replay = await agent
      .post('/api/v1/me/consents')
      .set('Idempotency-Key', key)
      .send(payload);
    expect(replay.status).toBe(200);
    expect((replay.body as { data: { id: string } }).data.id).toBe(
      (first.body as { data: { id: string } }).data.id,
    );
    const reused = await agent
      .post('/api/v1/me/consents')
      .set('Idempotency-Key', key)
      .send({ ...payload, event: 'revoked' });
    expect(reused.status).toBe(409);
    expect(reused.body).toMatchObject({ error: { code: 'idempotency_key_reused' } });
    expect(
      await t.db.select().from(userConsents).where(eq(userConsents.userId, userId)),
    ).toHaveLength(1);
  });

  it('a mesma chave de outro usuário não colide', async () => {
    const a = await signUpVerified(t);
    const b = await signUpVerified(t);
    const key = randomUUID();
    expect(
      (await a.agent.post('/api/v1/me/consents').set('Idempotency-Key', key).send(payload)).status,
    ).toBe(201);
    expect(
      (await b.agent.post('/api/v1/me/consents').set('Idempotency-Key', key).send(payload)).status,
    ).toBe(201);
  });

  it('estado atual é o evento mais recente por tipo; marketing não é implícito no aceite de termos', async () => {
    const { agent } = await signUpVerified(t);
    const post = (body: object) =>
      agent.post('/api/v1/me/consents').set('Idempotency-Key', randomUUID()).send(body);
    await post(payload);
    await post({
      consentType: 'marketing_email',
      documentVersion: 'v1',
      event: 'granted',
      source: 'web',
    });
    await post({
      consentType: 'marketing_email',
      documentVersion: 'v1',
      event: 'revoked',
      source: 'mobile',
    });

    const state = await agent.get('/api/v1/me/consents');
    const current = (state.body as { data: { current: { consentType: string; event: string }[] } })
      .data.current;
    expect(current).toHaveLength(2);
    expect(current.find((c) => c.consentType === 'marketing_email')?.event).toBe('revoked');
    expect(current.find((c) => c.consentType === 'terms_of_service')?.event).toBe('granted');
    expect(current.some((c) => c.consentType === 'marketing_push')).toBe(false);
  });

  it('o banco recusa UPDATE e DELETE em user_consents (append-only)', async () => {
    const { agent, userId } = await signUpVerified(t);
    await agent.post('/api/v1/me/consents').set('Idempotency-Key', randomUUID()).send(payload);
    await expect(
      t.db.execute(sql`UPDATE user_consents SET event = 'revoked' WHERE user_id = ${userId}`),
    ).rejects.toThrow();
    await expect(
      t.db.execute(sql`DELETE FROM user_consents WHERE user_id = ${userId}`),
    ).rejects.toThrow();
  });
});
