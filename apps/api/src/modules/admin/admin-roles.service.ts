import { Inject, Injectable } from '@nestjs/common';
import type { AdminRoleAssignment, CursorPage, GrantAdminRoleRequest } from '@bora-marca/contracts';
import { eq, sql } from 'drizzle-orm';

import { conflict, forbidden, notFound, validationFailed } from '../../common/http-errors.js';
import { DATABASE, type Database, type Transaction } from '../../database/client.js';
import { user } from '../../database/schema/index.js';
import { AuditService } from '../audit/audit.service.js';
import type { Actor } from '../authz/actor.js';
import { canManageAdminRoles } from '../authz/policies.js';
import {
  AdminRolesRepository,
  decodeCursor,
  encodeCursor,
  toAssignment,
} from './admin-roles.repository.js';

@Injectable()
export class AdminRolesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(AdminRolesRepository) private readonly repo: AdminRolesRepository,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async grant(
    actor: Actor,
    input: GrantAdminRoleRequest,
    requestId: string,
  ): Promise<AdminRoleAssignment> {
    if (!canManageAdminRoles(actor)) throw forbidden();
    return this.db.transaction(async (tx) => {
      await this.lockAdminChanges(tx, actor);
      const [target] = await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, input.userId))
        .for('update');
      if (!target)
        throw validationFailed([
          { path: 'userId', code: 'not_found', message: 'Usuário não encontrado.' },
        ]);

      const before = await this.repo.findByUserRoleForUpdate(tx, input.userId, input.role);
      if (before && before.revokedAt === null)
        throw conflict('Papel já está ativo para este usuário.');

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
      if (current.revokedAt !== null) throw conflict('Papel já está revogado.');
      if (current.role === 'admin') {
        if ((await this.repo.countActiveAdmins(tx)) <= 1) {
          throw conflict('Não é possível revogar o último admin ativo.');
        }
      }
      const row = await this.repo.revoke(tx, assignmentId);
      if (!row) throw conflict('Papel já está revogado.');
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

  /**
   * Serializa concessões/revogações (advisory lock da transação) e reconfere que o ator ainda é admin: sem isso
   * duas revogações simultâneas poderiam zerar os admins, ou um admin recém-revogado concluiria uma mudança.
   */
  private async lockAdminChanges(tx: Transaction, actor: Actor): Promise<void> {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(4206031002)`);
    if (!(await this.repo.isActiveAdminLocked(tx, actor.userId))) throw forbidden();
  }

  async list(limit: number, cursor: string | undefined): Promise<CursorPage<AdminRoleAssignment>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after)
      throw validationFailed([
        { path: 'cursor', code: 'invalid_cursor', message: 'Cursor inválido.' },
      ]);
    const { rows, hasMore } = await this.repo.page(limit, after);
    const last = rows.at(-1);
    return {
      items: rows.map(toAssignment),
      nextCursor: hasMore && last ? encodeCursor(last) : null,
    };
  }
}
