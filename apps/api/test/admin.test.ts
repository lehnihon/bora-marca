import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { adminRoleAssignments, auditLogs } from '../src/database/schema/index.js';
import {
  ageSessions,
  grantRoleDirect,
  signUpVerified,
  startTestApp,
  type TestApp,
} from './helpers.js';

let t: TestApp;
beforeAll(async () => {
  t = await startTestApp();
});
afterAll(async () => {
  await t.close();
});

async function newAdmin() {
  const admin = await signUpVerified(t, { name: 'Admin' });
  await grantRoleDirect(t, admin.userId, 'admin');
  return admin;
}

describe('papéis administrativos', () => {
  it('cliente, suporte e moderador não acessam a administração de papéis', async () => {
    const customer = await signUpVerified(t);
    const support = await signUpVerified(t);
    await grantRoleDirect(t, support.userId, 'support_agent');
    for (const agent of [customer.agent, support.agent]) {
      expect((await agent.get('/api/v1/admin/role-assignments')).status).toBe(403);
      const grant = await agent
        .post('/api/v1/admin/role-assignments')
        .send({ userId: customer.userId, role: 'admin', reason: 'tentativa de escalada' });
      expect(grant.status).toBe(403);
    }
  });

  it('admin concede papel com auditoria na mesma operação', async () => {
    const admin = await newAdmin();
    const target = await signUpVerified(t);
    const res = await admin.agent
      .post('/api/v1/admin/role-assignments')
      .set('X-Request-Id', 'teste-grant-0001')
      .send({ userId: target.userId, role: 'moderator', reason: 'equipe de moderação' });
    expect(res.status).toBe(201);
    const id = (res.body as { data: { id: string } }).data.id;

    const [log] = await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, id));
    expect(log).toMatchObject({
      actorUserId: admin.userId,
      actorType: 'admin',
      action: 'admin_role_granted',
      targetType: 'admin_role_assignment',
      requestId: 'teste-grant-0001',
      reason: 'equipe de moderação',
    });
    expect((await target.agent.get('/api/v1/me')).body).toMatchObject({
      data: { capabilities: { adminRoles: ['moderator'] } },
    });
  });

  it('não duplica papel ativo e valida o usuário-alvo', async () => {
    const admin = await newAdmin();
    const target = await signUpVerified(t);
    const body = { userId: target.userId, role: 'moderator', reason: 'primeira concessão' };
    expect((await admin.agent.post('/api/v1/admin/role-assignments').send(body)).status).toBe(201);
    expect((await admin.agent.post('/api/v1/admin/role-assignments').send(body)).status).toBe(409);
    const ghost = await admin.agent
      .post('/api/v1/admin/role-assignments')
      .send({ userId: 'usuario-inexistente', role: 'moderator', reason: 'alvo inexistente' });
    expect(ghost.status).toBe(422);
    expect(ghost.body).toMatchObject({ error: { fieldErrors: [{ path: 'userId' }] } });
  });

  it('revoga e reativa a mesma linha, sem duplicar', async () => {
    const admin = await newAdmin();
    const target = await signUpVerified(t);
    const granted = await admin.agent
      .post('/api/v1/admin/role-assignments')
      .send({ userId: target.userId, role: 'support_agent', reason: 'atendimento' });
    const id = (granted.body as { data: { id: string } }).data.id;

    const revoked = await admin.agent
      .post(`/api/v1/admin/role-assignments/${id}/revoke`)
      .send({ reason: 'saiu da equipe' });
    expect(revoked.status).toBe(200);
    expect((revoked.body as { data: { revokedAt: string | null } }).data.revokedAt).not.toBeNull();
    expect(
      (
        await admin.agent
          .post(`/api/v1/admin/role-assignments/${id}/revoke`)
          .send({ reason: 'de novo' })
      ).status,
    ).toBe(409);
    expect((await target.agent.get('/api/v1/me')).body).toMatchObject({
      data: { capabilities: { adminRoles: [] } },
    });

    const again = await admin.agent
      .post('/api/v1/admin/role-assignments')
      .send({ userId: target.userId, role: 'support_agent', reason: 'voltou à equipe' });
    expect(again.status).toBe(201);
    expect((again.body as { data: { id: string } }).data.id).toBe(id);
    const rows = await t.db
      .select()
      .from(adminRoleAssignments)
      .where(
        and(
          eq(adminRoleAssignments.userId, target.userId),
          eq(adminRoleAssignments.role, 'support_agent'),
        ),
      );
    expect(rows).toHaveLength(1);
    const actions = (await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, id))).map(
      (l) => l.action,
    );
    expect(actions.sort()).toEqual([
      'admin_role_granted',
      'admin_role_granted',
      'admin_role_revoked',
    ]);
  });

  it('não permite revogar o último admin ativo, nem em revogações simultâneas', async () => {
    // Banco compartilhado entre testes: revoga os demais admins até sobrar um par controlado.
    const a = await newAdmin();
    const b = await newAdmin();
    const others = (
      await t.db.select().from(adminRoleAssignments).where(eq(adminRoleAssignments.role, 'admin'))
    ).filter((row) => row.revokedAt === null && row.userId !== a.userId && row.userId !== b.userId);
    for (const row of others) {
      expect(
        (
          await a.agent
            .post(`/api/v1/admin/role-assignments/${row.id}/revoke`)
            .send({ reason: 'limpeza do teste' })
        ).status,
      ).toBe(200);
    }
    const idOf = async (userId: string) =>
      (
        await t.db
          .select()
          .from(adminRoleAssignments)
          .where(
            and(eq(adminRoleAssignments.userId, userId), eq(adminRoleAssignments.role, 'admin')),
          )
      )[0]?.id ?? '';

    // a revoga b e b revoga a ao mesmo tempo: no máximo uma revogação pode vencer.
    const results = await Promise.all([
      a.agent
        .post(`/api/v1/admin/role-assignments/${await idOf(b.userId)}/revoke`)
        .send({ reason: 'corrida simultânea' }),
      b.agent
        .post(`/api/v1/admin/role-assignments/${await idOf(a.userId)}/revoke`)
        .send({ reason: 'corrida simultânea' }),
    ]);
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s !== 200).every((s) => s === 403 || s === 409)).toBe(true);
    const active = (
      await t.db.select().from(adminRoleAssignments).where(eq(adminRoleAssignments.role, 'admin'))
    ).filter((row) => row.revokedAt === null);
    expect(active).toHaveLength(1);

    // O último admin não consegue revogar a si mesmo.
    const last = active[0];
    const lastAgent = last?.userId === a.userId ? a.agent : b.agent;
    const self = await lastAgent
      .post(`/api/v1/admin/role-assignments/${last?.id ?? ''}/revoke`)
      .send({ reason: 'auto revogação' });
    expect(self.status).toBe(409);
  });

  it('exige sessão recente para funções administrativas', async () => {
    const admin = await newAdmin();
    await ageSessions(t, admin.userId, t.config.adminSessionMaxAgeSeconds + 60);
    const res = await admin.agent.get('/api/v1/admin/role-assignments');
    expect(res.status).toBe(403);
    expect((await admin.agent.get('/api/v1/me')).status).toBe(200);
  });

  it('pagina por cursor estável e recusa cursor adulterado', async () => {
    const admin = await newAdmin();
    for (let i = 0; i < 3; i += 1) {
      const target = await signUpVerified(t);
      await admin.agent
        .post('/api/v1/admin/role-assignments')
        .send({ userId: target.userId, role: 'moderator', reason: `lote de teste ${String(i)}` });
    }
    const seen = new Set<string>();
    let cursor: string | null = null;
    do {
      const res = await admin.agent
        .get('/api/v1/admin/role-assignments')
        .query(cursor ? { limit: 2, cursor } : { limit: 2 });
      expect(res.status).toBe(200);
      const page = res.body as {
        data: { id: string }[];
        meta: { page: { limit: number; nextCursor: string | null; hasMore: boolean } };
      };
      expect(page.data.length).toBeLessThanOrEqual(2);
      expect(page.meta.page.limit).toBe(2);
      expect(page.meta.page.hasMore).toBe(page.meta.page.nextCursor !== null);
      for (const item of page.data) {
        expect(seen.has(item.id)).toBe(false);
        seen.add(item.id);
      }
      cursor = page.meta.page.nextCursor;
    } while (cursor);
    expect(seen.size).toBeGreaterThanOrEqual(4);

    expect(
      (await admin.agent.get('/api/v1/admin/role-assignments').query({ cursor: 'adulterado' }))
        .status,
    ).toBe(422);
    expect(
      (await admin.agent.get('/api/v1/admin/role-assignments').query({ limit: 500 })).status,
    ).toBe(422);
  });
});
