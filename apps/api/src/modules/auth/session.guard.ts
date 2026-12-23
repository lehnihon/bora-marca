import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AccountType, AdminRole } from '@bora-marca/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';

import { accountTypeNotAllowed, forbidden, unauthenticated } from '../../common/errors.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { AdminRolesRepository } from '../admin/admin-roles.repository.js';
import type { Actor } from '../authz/actor.js';
import { hasAnyAdminRole } from '../authz/policies.js';
import { ACCOUNT_TYPE, ADMIN_ROLES, IS_PUBLIC } from './auth.decorators.js';
import { AUTH, type Auth } from './auth.factory.js';
import { UserProfilesRepository } from '../users/user-profiles.repository.js';

/**
 * Guard global de /api/v1: resolve a sessão pelo Better Auth (cookie), monta o `Actor` e aplica o requisito
 * administrativo. A autorização por recurso continua nas políticas de cada caso de uso.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(AdminRolesRepository) private readonly adminRoles: AdminRolesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(UserProfilesRepository) private readonly profiles: UserProfilesRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, targets)) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const result = await this.auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!result) throw unauthenticated();

    const actor: Actor = {
      userId: result.user.id,
      email: result.user.email,
      emailVerified: result.user.emailVerified,
      name: result.user.name,
      sessionId: result.session.id,
      sessionCreatedAt: new Date(result.session.createdAt),
      adminRoles: await this.adminRoles.activeRoles(result.user.id),
    };
    req.actor = actor;

    const type = this.reflector.getAllAndOverride<AccountType | undefined>(ACCOUNT_TYPE, targets);
    if (type && (await this.profiles.accountType(actor.userId)) !== type) {
      throw accountTypeNotAllowed(type);
    }

    const required = this.reflector.getAllAndOverride<AdminRole[] | undefined>(
      ADMIN_ROLES,
      targets,
    );
    if (required && required.length > 0) {
      if (!hasAnyAdminRole(actor, required)) throw forbidden();
      const ageSeconds = (Date.now() - actor.sessionCreatedAt.getTime()) / 1000;
      if (ageSeconds > this.config.adminSessionMaxAgeSeconds) {
        throw forbidden('Entre novamente para acessar funções administrativas.');
      }
    }
    return true;
  }
}
