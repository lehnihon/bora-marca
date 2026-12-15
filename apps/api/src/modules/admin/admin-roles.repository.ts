import { Inject, Injectable } from '@nestjs/common';
import type { AdminRole, AdminRoleAssignment } from '@bora-marca/contracts';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { adminRoleAssignments } from '../../database/schema/index.js';

type AssignmentRow = typeof adminRoleAssignments.$inferSelect;

export function toAssignment(row: AssignmentRow): AdminRoleAssignment {
  return {
    id: row.id,
    userId: row.userId,
    role: row.role,
    grantedByUserId: row.grantedByUserId,
    grantedAt: row.grantedAt.toISOString(),
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
  };
}

/** Cursor opaco = base64url(JSON [grantedAt ISO, id]); ordenação estável por (granted_at, id). */
export function encodeCursor(row: AssignmentRow): string {
  return Buffer.from(JSON.stringify([row.grantedAt.toISOString(), row.id])).toString('base64url');
}

export function decodeCursor(cursor: string): { grantedAt: Date; id: string } | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [at, id] = parsed as [unknown, unknown];
    if (typeof at !== 'string' || typeof id !== 'string') return null;
    const grantedAt = new Date(at);
    if (Number.isNaN(grantedAt.getTime()) || !/^[0-9a-f-]{36}$/.test(id)) return null;
    return { grantedAt, id };
  } catch {
    return null;
  }
}

/**
 * O PostgreSQL guarda microssegundos e o `Date` do JS só milissegundos: ordenar e comparar pelo valor truncado
 * em ms mantém o cursor exato (sem repetir nem pular itens).
 */
const grantedAtMs = sql`date_trunc('milliseconds', ${adminRoleAssignments.grantedAt})`;

@Injectable()
export class AdminRolesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async activeRoles(userId: string): Promise<AdminRole[]> {
    const rows = await this.db
      .select({ role: adminRoleAssignments.role })
      .from(adminRoleAssignments)
      .where(and(eq(adminRoleAssignments.userId, userId), isNull(adminRoleAssignments.revokedAt)));
    return rows.map((row) => row.role);
  }

  async findForUpdate(tx: DbOrTx, id: string): Promise<AssignmentRow | undefined> {
    const [row] = await tx
      .select()
      .from(adminRoleAssignments)
      .where(eq(adminRoleAssignments.id, id))
      .for('update');
    return row;
  }

  async findByUserRoleForUpdate(
    tx: DbOrTx,
    userId: string,
    role: AdminRole,
  ): Promise<AssignmentRow | undefined> {
    const [row] = await tx
      .select()
      .from(adminRoleAssignments)
      .where(and(eq(adminRoleAssignments.userId, userId), eq(adminRoleAssignments.role, role)))
      .for('update');
    return row;
  }

  /** Concede ou reativa a mesma linha (unique `(user_id, role)`), sem duplicar. */
  async upsertActive(
    tx: DbOrTx,
    userId: string,
    role: AdminRole,
    grantedBy: string | null,
  ): Promise<AssignmentRow> {
    const [row] = await tx
      .insert(adminRoleAssignments)
      .values({ userId, role, grantedByUserId: grantedBy })
      .onConflictDoUpdate({
        target: [adminRoleAssignments.userId, adminRoleAssignments.role],
        set: {
          revokedAt: null,
          grantedAt: sql`now()`,
          grantedByUserId: grantedBy,
          updatedAt: sql`now()`,
        },
      })
      .returning();
    if (!row) throw new Error('admin role upsert returned nothing');
    return row;
  }

  async revoke(tx: DbOrTx, id: string): Promise<AssignmentRow | undefined> {
    const [row] = await tx
      .update(adminRoleAssignments)
      .set({ revokedAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(adminRoleAssignments.id, id), isNull(adminRoleAssignments.revokedAt)))
      .returning();
    return row;
  }

  /** Reconfere, dentro da transação e com lock, que o ator ainda é admin (o guard roda antes da transação). */
  async isActiveAdminLocked(tx: DbOrTx, userId: string): Promise<boolean> {
    const rows = await tx
      .select({ id: adminRoleAssignments.id })
      .from(adminRoleAssignments)
      .where(
        and(
          eq(adminRoleAssignments.userId, userId),
          eq(adminRoleAssignments.role, 'admin'),
          isNull(adminRoleAssignments.revokedAt),
        ),
      )
      .for('share');
    return rows.length > 0;
  }

  async countActiveAdmins(tx: DbOrTx): Promise<number> {
    const [row] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(adminRoleAssignments)
      .where(and(eq(adminRoleAssignments.role, 'admin'), isNull(adminRoleAssignments.revokedAt)));
    return row?.count ?? 0;
  }

  async page(
    limit: number,
    after: { grantedAt: Date; id: string } | null,
  ): Promise<{ rows: AssignmentRow[]; hasMore: boolean }> {
    const rows = await this.db
      .select()
      .from(adminRoleAssignments)
      .where(
        after
          ? sql`(${grantedAtMs}, ${adminRoleAssignments.id}) > (${after.grantedAt.toISOString()}::timestamptz, ${after.id}::uuid)`
          : undefined,
      )
      .orderBy(grantedAtMs, adminRoleAssignments.id)
      .limit(limit + 1);
    return { rows: rows.slice(0, limit), hasMore: rows.length > limit };
  }
}
