import { Inject, Injectable } from '@nestjs/common';
import type { ConsentEventResponse, RecordConsentRequest } from '@bora-marca/contracts';
import { desc, eq } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { userConsents } from '../../database/schema/index.js';

export type ConsentRow = typeof userConsents.$inferSelect;

export function toConsentEvent(row: ConsentRow): ConsentEventResponse {
  return {
    id: row.id,
    consentType: row.consentType,
    documentVersion: row.documentVersion,
    event: row.event,
    source: row.source,
    occurredAt: row.occurredAt.toISOString(),
  };
}

export interface InsertConsentResult {
  readonly row: ConsentRow;
  /** `false` quando o `event_key` já existia: `row` é o evento original, cujo conteúdo o service compara. */
  readonly inserted: boolean;
}

@Injectable()
export class UserConsentsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * Append-only: insere o evento ou, se o `event_key` já existe, devolve o original. A unicidade é garantida pelo
   * banco, não por memória; decidir se a repetição é replay ou conflito é regra do `UsersService`.
   */
  async insertOrGetExisting(
    userId: string,
    eventKey: string,
    input: RecordConsentRequest,
  ): Promise<InsertConsentResult> {
    const [inserted] = await this.db
      .insert(userConsents)
      .values({ userId, eventKey, ...input })
      .onConflictDoNothing({ target: userConsents.eventKey })
      .returning();
    if (inserted) return { row: inserted, inserted: true };

    const existing = await this.db.query.userConsents.findFirst({
      where: eq(userConsents.eventKey, eventKey),
    });
    if (!existing) throw new Error('consent event missing after conflict');
    return { row: existing, inserted: false };
  }

  /** Estado atual: evento mais recente por tipo. */
  async currentState(userId: string): Promise<ConsentRow[]> {
    return this.db
      .selectDistinctOn([userConsents.consentType])
      .from(userConsents)
      .where(eq(userConsents.userId, userId))
      .orderBy(userConsents.consentType, desc(userConsents.occurredAt), desc(userConsents.id));
  }
}
