import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, gte, inArray, isNull, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businessClaims,
  businesses,
  businessSources,
  privacyRequests,
  publicDataSuppressions,
} from '../../database/schema/index.js';

export type PrivacyRow = typeof privacyRequests.$inferSelect;

const OPEN = ['received', 'in_review', 'awaiting_requester'] as const;

@Injectable()
export class PrivacyRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async business(slug: string) {
    const [row] = await this.db
      .select()
      .from(businesses)
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.moderationStatus, 'approved'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
        ),
      );
    return row;
  }

  async businessById(businessId: string, db: DbOrTx = this.db) {
    const [row] = await db.select().from(businesses).where(eq(businesses.id, businessId));
    return row;
  }

  async countFrom(ipHash: string, since: Date): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(privacyRequests)
      .where(
        and(eq(privacyRequests.requesterIpHash, ipHash), gte(privacyRequests.requestedAt, since)),
      );
    return row?.total ?? 0;
  }

  async insert(values: typeof privacyRequests.$inferInsert, db: DbOrTx): Promise<PrivacyRow> {
    const [row] = await db.insert(privacyRequests).values(values).returning();
    if (!row) throw new Error('privacy request not inserted');
    return row;
  }

  /** Pedidos abertos sobre perfis; devolve `limit + 1` linhas, pelo prazo. */
  queue(limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${privacyRequests.dueAt})`;
    return this.db
      .select()
      .from(privacyRequests)
      .where(
        and(
          inArray(privacyRequests.status, [...OPEN]),
          inArray(privacyRequests.requestType, ['correction', 'public_source_opt_out']),
          after
            ? sql`(${at}, ${privacyRequests.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(privacyRequests.id))
      .limit(limit + 1);
  }

  async lock(requestId: string, tx: DbOrTx): Promise<PrivacyRow | undefined> {
    const [row] = await tx
      .select()
      .from(privacyRequests)
      .where(eq(privacyRequests.id, requestId))
      .for('update');
    return row;
  }

  async close(
    requestId: string,
    values: {
      status: 'completed' | 'rejected';
      processedByUserId: string;
      resolutionNotes: string;
    },
    tx: DbOrTx,
  ): Promise<PrivacyRow> {
    const now = new Date();
    const [row] = await tx
      .update(privacyRequests)
      .set({ ...values, completedAt: now, updatedAt: now })
      .where(eq(privacyRequests.id, requestId))
      .returning();
    if (!row) throw new Error('privacy request not closed');
    return row;
  }

  /** Perfil removido não pode terminar de ser reivindicado. */
  async cancelClaims(businessId: string, tx: DbOrTx): Promise<void> {
    await tx
      .update(businessClaims)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(
        and(
          eq(businessClaims.businessId, businessId),
          inArray(businessClaims.status, [
            'started',
            'pending_contact_verification',
            'pending_manual_review',
          ]),
        ),
      );
    await tx
      .update(businesses)
      .set({ claimState: 'unclaimed' })
      .where(eq(businesses.id, businessId));
  }

  async unpublish(businessId: string, tx: DbOrTx): Promise<void> {
    await tx
      .update(businesses)
      .set({ publicSourceOptOutAt: new Date(), updatedAt: new Date() })
      .where(eq(businesses.id, businessId));
  }

  sources(businessId: string, tx: DbOrTx) {
    return tx.select().from(businessSources).where(eq(businessSources.businessId, businessId));
  }

  async suppress(values: (typeof publicDataSuppressions.$inferInsert)[], tx: DbOrTx) {
    if (values.length > 0) {
      await tx.insert(publicDataSuppressions).values(values).onConflictDoNothing();
    }
  }

  /** Consulta obrigatória de qualquer importador antes de criar ou republicar. */
  async isSuppressed(sourceName: string, recordKeyHash: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: publicDataSuppressions.id })
      .from(publicDataSuppressions)
      .where(
        and(
          eq(publicDataSuppressions.sourceName, sourceName),
          eq(publicDataSuppressions.externalRecordKeyHash, recordKeyHash),
        ),
      );
    return Boolean(row);
  }
}
