import { Inject, Injectable } from '@nestjs/common';
import type { DisputeSource } from '@bora-marca/contracts';
import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { appointments, businesses, orders, serviceRequests } from '../../database/schema/index.js';

const TABLES = {
  appointment: appointments,
  service_request: serviceRequests,
  order: orders,
} as const;

export interface DisputeRow {
  readonly sourceType: DisputeSource;
  readonly sourceId: string;
  readonly businessId: string | null;
  readonly customerUserId: string;
  readonly openedByUserId: string | null;
  readonly reason: string | null;
  readonly openedAt: Date;
  readonly completedAt: Date | null;
}

/** Contestações abertas e a decisão de suporte, sobre as três contratações. Só persiste. */
@Injectable()
export class DisputeRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async open(): Promise<(DisputeRow & { businessName: string })[]> {
    const found: (DisputeRow & { businessName: string })[] = [];
    for (const type of Object.keys(TABLES) as DisputeSource[]) {
      const table = TABLES[type];
      const rows = await this.db
        .select({
          sourceId: table.id,
          businessId: table.businessId,
          customerUserId: table.customerUserId,
          openedByUserId: table.disputeOpenedByUserId,
          reason: table.disputeReason,
          openedAt: table.disputeOpenedAt,
          completedAt: table.completedAt,
          businessName: businesses.name,
        })
        .from(table)
        .innerJoin(businesses, eq(businesses.id, table.businessId))
        .where(
          and(
            isNotNull(table.disputeOpenedAt),
            isNull(table.completionReversedAt),
            isNull(table.disputeResolvedAt),
          ),
        )
        .orderBy(asc(table.disputeOpenedAt))
        .limit(100);
      for (const row of rows) {
        if (row.openedAt) found.push({ ...row, sourceType: type, openedAt: row.openedAt });
      }
    }
    return found.sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime()).slice(0, 100);
  }

  async lock(type: DisputeSource, id: string, tx: DbOrTx) {
    const table = TABLES[type];
    const [row] = await tx
      .select({
        id: table.id,
        disputeOpenedAt: table.disputeOpenedAt,
        completionReversedAt: table.completionReversedAt,
      })
      .from(table)
      .where(eq(table.id, id))
      .for('update');
    return row;
  }

  /** Contestação improcedente: a conclusão volta a valer; quem decidiu e por quê ficam na linha e na auditoria. */
  async dismiss(
    type: DisputeSource,
    id: string,
    actorUserId: string,
    notes: string,
    tx: DbOrTx,
  ): Promise<void> {
    const table = TABLES[type];
    await tx
      .update(table)
      .set({
        disputeOpenedAt: null,
        disputeResolution: 'dismissed',
        disputeResolutionNotes: notes,
        disputeResolvedByUserId: actorUserId,
        disputeResolvedAt: new Date(),
      })
      .where(eq(table.id, id));
  }

  /** Execução revertida: a contestação permanece aberta no registro e a conclusão deixa de ser elegível. */
  async invalidate(
    type: DisputeSource,
    id: string,
    actorUserId: string,
    notes: string,
    tx: DbOrTx,
  ): Promise<void> {
    const table = TABLES[type];
    const at = new Date();
    await tx
      .update(table)
      .set({
        disputeResolution: 'execution_invalidated',
        disputeResolutionNotes: notes,
        disputeResolvedByUserId: actorUserId,
        disputeResolvedAt: at,
        completionReversedAt: at,
      })
      .where(eq(table.id, id));
  }
}
