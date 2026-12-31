import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, lt, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  creditConsumptions,
  creditGrants,
  levelAchievements,
  levels,
  subscriptions,
  user,
} from '../../database/schema/index.js';
import { accountTypeOf } from '../users/user-profiles.repository.js';

@Injectable()
export class CreditRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async balance(userId: string, tx: DbOrTx): Promise<number> {
    const [row] = await tx
      .select({
        total: sql<number>`coalesce(sum(${creditGrants.quantity} - ${creditGrants.consumedQuantity}), 0)::int`,
      })
      .from(creditGrants)
      .where(and(eq(creditGrants.userId, userId), eq(creditGrants.status, 'active')));
    return row?.total ?? 0;
  }

  async keys(userId: string, tx: DbOrTx): Promise<Set<string>> {
    const rows = await tx
      .select({ key: creditGrants.sourceEventKey })
      .from(creditGrants)
      .where(eq(creditGrants.userId, userId));
    return new Set(rows.map((row) => row.key));
  }

  accountType(userId: string, tx: DbOrTx) {
    return accountTypeOf(tx, userId);
  }

  /** Ordem do maior nível conquistado; sem nenhum, o inicial. */
  async levelOrder(userId: string, tx: DbOrTx): Promise<number> {
    const [row] = await tx
      .select({ top: sql<number>`coalesce(max(${levels.sortOrder}), 1)::int` })
      .from(levelAchievements)
      .innerJoin(levels, eq(levels.id, levelAchievements.levelId))
      .where(eq(levelAchievements.userId, userId));
    return row?.top ?? 1;
  }

  /** Níveis já conquistados que dão crédito. */
  levelBonuses(userId: string, tx: DbOrTx) {
    return tx
      .select({ levelId: levels.id, bonus: levels.creditBonus })
      .from(levelAchievements)
      .innerJoin(levels, eq(levels.id, levelAchievements.levelId))
      .where(eq(levelAchievements.userId, userId))
      .orderBy(asc(levels.sortOrder));
  }

  async grant(values: typeof creditGrants.$inferInsert, tx: DbOrTx): Promise<void> {
    await tx.insert(creditGrants).values(values).onConflictDoNothing();
  }

  /** Lote mais antigo com saldo. */
  async oldestAvailable(userId: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(creditGrants)
      .where(
        and(
          eq(creditGrants.userId, userId),
          eq(creditGrants.status, 'active'),
          lt(creditGrants.consumedQuantity, creditGrants.quantity),
        ),
      )
      .orderBy(asc(creditGrants.createdAt), asc(creditGrants.id))
      .limit(1)
      .for('update');
    return row;
  }

  async consume(
    grant: { id: string; consumedQuantity: number },
    values: typeof creditConsumptions.$inferInsert,
    tx: DbOrTx,
  ): Promise<void> {
    await tx.insert(creditConsumptions).values(values);
    await tx
      .update(creditGrants)
      .set({ consumedQuantity: grant.consumedQuantity + 1, updatedAt: new Date() })
      .where(eq(creditGrants.id, grant.id));
  }

  async revokeUnused(userId: string, tx: DbOrTx): Promise<void> {
    await tx
      .update(creditGrants)
      .set({ status: 'revoked', updatedAt: new Date() })
      .where(
        and(
          eq(creditGrants.userId, userId),
          eq(creditGrants.status, 'active'),
          lt(creditGrants.consumedQuantity, creditGrants.quantity),
        ),
      );
  }

  async userByEmail(email: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(sql`lower(${user.email})`, email.toLowerCase()));
    return row;
  }

  /** Assinantes vigentes ainda sem a recarga do mês. */
  async awaitingRecharge(now: Date, key: string): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ userId: subscriptions.userId })
      .from(subscriptions)
      .leftJoin(
        creditGrants,
        and(eq(creditGrants.userId, subscriptions.userId), eq(creditGrants.sourceEventKey, key)),
      )
      .where(
        and(
          sql`${subscriptions.status} in ('trialing', 'active', 'comped')`,
          sql`${subscriptions.startsAt} <= ${now.toISOString()}`,
          sql`${subscriptions.currentPeriodEnd} > ${now.toISOString()}`,
          isNull(creditGrants.id),
        ),
      )
      .limit(500);
    return rows.map((row) => row.userId);
  }
}
