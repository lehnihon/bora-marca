import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { serviceRequestAttachments } from '../../database/schema/index.js';

@Injectable()
export class RequestAttachmentsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  list(requestId: string) {
    return this.db
      .select({ mediaId: serviceRequestAttachments.mediaId })
      .from(serviceRequestAttachments)
      .where(eq(serviceRequestAttachments.serviceRequestId, requestId))
      .orderBy(asc(serviceRequestAttachments.sortOrder), asc(serviceRequestAttachments.createdAt));
  }

  /** Vincula sob lock do pedido, para dois envios simultâneos não passarem do teto. */
  async add(requestId: string, mediaId: string, userId: string, limit: number): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${requestId}, 9))`);
      const linked = await tx
        .select({ mediaId: serviceRequestAttachments.mediaId })
        .from(serviceRequestAttachments)
        .where(eq(serviceRequestAttachments.serviceRequestId, requestId));
      // Repetir o mesmo envio (rede caiu antes da resposta) não conta de novo nem esbarra no teto.
      if (linked.some((row) => row.mediaId === mediaId)) return true;
      const total = linked.length;
      if (total >= limit) return false;
      await tx
        .insert(serviceRequestAttachments)
        .values({
          serviceRequestId: requestId,
          mediaId,
          uploadedByUserId: userId,
          sortOrder: total,
        })
        .onConflictDoNothing();
      return true;
    });
  }

  async remove(requestId: string, mediaId: string): Promise<boolean> {
    const rows = await this.db
      .delete(serviceRequestAttachments)
      .where(
        and(
          eq(serviceRequestAttachments.serviceRequestId, requestId),
          eq(serviceRequestAttachments.mediaId, mediaId),
        ),
      )
      .returning({ id: serviceRequestAttachments.id });
    return rows.length > 0;
  }
}
