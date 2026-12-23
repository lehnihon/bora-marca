import { describe, expect, it } from 'vitest';

import { grantAdminRoleRequestSchema } from '@bora-marca/contracts';
import { modulesFor, routes, safeNextPath } from '../lib/navigation';
import { resolveServerEnv } from '../lib/server-env';
import { formatInstant, grantFormSchema, upsertAssignment } from '../screens/access/access-forms';

const assignment = {
  id: '6f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10',
  userId: 'user_1',
  role: 'moderator' as const,
  grantedByUserId: 'admin_1',
  grantedAt: '2026-12-15T13:00:00.000Z',
  revokedAt: null,
};

describe('papéis e navegação do backoffice', () => {
  it('cada papel vê só os módulos permitidos', () => {
    expect(modulesFor(['support_agent']).map((m) => m.href)).toEqual([
      routes.overview,
      routes.disputes,
      routes.trackingAccess,
      routes.deliveries,
    ]);
    const review = [
      routes.overview,
      routes.claims,
      routes.businesses,
      routes.profileRequests,
      routes.reviewReports,
      routes.promotionReports,
    ];
    expect(modulesFor(['moderator']).map((m) => m.href)).toEqual(review);
    expect(modulesFor(['admin']).map((m) => m.href)).toEqual([
      ...review,
      routes.disputes,
      routes.trackingAccess,
      routes.deliveries,
      routes.catalog,
      routes.bookingRules,
      routes.planPrices,
      routes.subscriptions,
      routes.credits,
      routes.points,
      routes.access,
    ]);
    expect(modulesFor([])).toEqual([]);
  });

  it('safeNextPath bloqueia open redirect', () => {
    expect(safeNextPath('/access')).toBe('/access');
    for (const value of ['//evil.com', '/\\evil.com', 'https://evil.com', '', undefined]) {
      expect(safeNextPath(value)).toBe('/');
    }
  });

  it('API_INTERNAL_URL é obrigatória fora de ambientes locais', () => {
    expect(() => resolveServerEnv({ APP_ENV: 'production' })).toThrow(/obrigatória/);
    expect(resolveServerEnv({ APP_ENV: 'ci' }).apiInternalUrl).toBe('http://localhost:3000');
  });
});

describe('formulários de acesso', () => {
  it('concessão exige usuário, papel e motivo; o DTO bate com o contrato', () => {
    const empty = grantFormSchema.safeParse({ userId: '', role: '', reason: '' });
    expect(empty.success).toBe(false);
    const issues = empty.error?.issues.map((issue) => issue.path.join('.')) ?? [];
    expect(issues).toEqual(expect.arrayContaining(['userId', 'role', 'reason']));
    const values = { userId: 'user_1', role: 'admin', reason: 'Plantão de suporte' };
    expect(grantFormSchema.safeParse(values).success).toBe(true);
    expect(grantAdminRoleRequestSchema.safeParse(values).success).toBe(true);
  });

  it('revogação atualiza a linha; concessão nova entra no topo', () => {
    const revoked = { ...assignment, revokedAt: '2026-12-15T14:00:00.000Z' };
    expect(upsertAssignment([assignment], revoked)).toEqual([revoked]);
    const other = {
      ...assignment,
      id: '7f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10',
      role: 'admin' as const,
    };
    expect(upsertAssignment([assignment], other)[0]).toBe(other);
  });

  it('datas usam o fuso do perfil', () => {
    expect(formatInstant('2026-12-15T13:00:00.000Z', 'America/Sao_Paulo')).toBe(
      '15/12/2026, 10:00',
    );
    expect(formatInstant('2026-12-15T13:00:00.000Z', 'America/Manaus')).toBe('15/12/2026, 09:00');
  });
});
