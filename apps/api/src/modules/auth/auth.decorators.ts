import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { AccountType, AdminRole } from '@bora-marca/contracts';
import type { Request } from 'express';

import type { Actor } from '../authz/actor.js';

export const IS_PUBLIC = 'bora:isPublic';
export const ADMIN_ROLES = 'bora:adminRoles';

/** Rota sem sessão (health/readiness). Todo o resto de /api/v1 exige sessão por padrão. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Exige um dos papéis administrativos ativos e sessão recente (NFR-SECURITY-003). */
export const RequireAdminRoles = (...roles: AdminRole[]) => SetMetadata(ADMIN_ROLES, roles);

export const ACCOUNT_TYPE = 'bora:accountType';

/** Ação exclusiva de quem contrata ou de quem atende (ADR 0026). */
export const RequireAccountType = (type: AccountType) => SetMetadata(ACCOUNT_TYPE, type);

export const CurrentActor = createParamDecorator((_data: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest<Request>().actor;
  if (!actor) throw new Error('CurrentActor used on a route without session');
  return actor;
});
