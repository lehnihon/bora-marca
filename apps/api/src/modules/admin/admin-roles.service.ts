import { Inject, Injectable } from '@nestjs/common';
import type { AdminRoleAssignment, GrantAdminRoleRequest } from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { forbidden, notFound } from '../../common/errors.js';
import { type PageResult, toPage } from '../../common/page.js';
import { DATABASE, type Database, type Transaction } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { canManageAdminRoles } from '../authz/policies.js';
import {
  invalidCursor,
  lastActiveAdmin,
  roleAlreadyActive,
  roleAlreadyRevoked,
  targetUserNotFound,
} from './admin-roles.errors.js';
import {
  AdminRolesRepository,
  assignmentCursorKey,
  toAssignment,
} from './admin-roles.repository.js';

@Injectable()
export class AdminRolesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(AdminRolesRepository) private readonly repo: AdminRolesRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async grant(
    actor: Actor,
    input: GrantAdminRoleRequest,
    requestId: string,
  ): Promise<AdminRoleAssignment> {
    if (!canManageAdminRoles(actor)) throw forbidden();
    return this.db.transaction(async (tx) => {
      await this.lockAdminChanges(tx, actor);
      if (!(await this.repo.lockUser(tx, input.userId))) throw targetUserNotFound();

      const before = await this.repo.findByUserRoleForUpdate(tx, input.userId, input.role);
      if (before && before.revokedAt === null) throw roleAlreadyActive();

      const row = await this.repo.upsertActive(tx, input.userId, input.role, actor.userId);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'admin_role_granted',
          targetType: 'admin_role_assignment',
          targetId: row.id,
          requestId,
          before: before ? toAssignment(before) : null,
          after: toAssignment(row),
          reason: input.reason,
        },
        tx,
      );
      return toAssignment(row);
    });
  }

  async revoke(
    actor: Actor,
    assignmentId: string,
    reason: string,
    requestId: string,
  ): Promise<AdminRoleAssignment> {
    if (!canManageAdminRoles(actor)) throw forbidden();
    return this.db.transaction(async (tx) => {
      await this.lockAdminChanges(tx, actor);
      const current = await this.repo.findForUpdate(tx, assignmentId);
      if (!current) throw notFound();
      if (current.revokedAt !== null) throw roleAlreadyRevoked();
      if (current.role === 'admin' && (await this.repo.countActiveAdmins(tx)) <= 1) {
        throw lastActiveAdmin();
      }
      const row = await this.repo.revoke(tx, assignmentId);
      if (!row) throw roleAlreadyRevoked();
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'admin_role_revoked',
          targetType: 'admin_role_assignment',
          targetId: row.id,
          requestId,
          before: toAssignment(current),
          after: toAssignment(row),
          reason,
        },
        tx,
      );
      return toAssignment(row);
    });
  }

  async list(limit: number, cursor: string | undefined): Promise<PageResult<AdminRoleAssignment>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.pageRows(limit, after);
    return toPage(rows, limit, assignmentCursorKey).map(toAssignment);
  }

  /**
   * Serializa concessões/revogações e reconfere que o ator ainda é admin: sem isso duas revogações simultâneas
   * poderiam zerar os admins, ou um admin recém-revogado concluiria uma mudança (o guard roda antes da transação).
   */
  private async lockAdminChanges(tx: Transaction, actor: Actor): Promise<void> {
    await this.repo.lockAdminChanges(tx);
    if (!(await this.repo.isActiveAdminLocked(tx, actor.userId))) throw forbidden();
  }
}
