import { Inject, Injectable } from '@nestjs/common';
import type { ConsentEventResponse, RecordConsentRequest } from '@bora-marca/contracts';
import { desc, eq } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { userConsents } from '../../database/schema/index.js';

type ConsentRow = typeof userConsents.$inferSelect;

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

export type RecordConsentResult =
  | { readonly status: 'created'; readonly row: ConsentRow }
  | { readonly status: 'replayed'; readonly row: ConsentRow }
  | { readonly status: 'key_reused' };

@Injectable()
export class UserConsentsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * Append-only e idempotente: `event_key` = usuário + Idempotency-Key. Repetir a mesma chave com o mesmo conteúdo
   * devolve o evento original; com outro conteúdo é conflito. A unicidade é garantida pelo banco, não por memória.
   */
  async record(
    userId: string,
    idempotencyKey: string,
    input: RecordConsentRequest,
  ): Promise<RecordConsentResult> {
    const eventKey = `${userId}:${idempotencyKey}`;
    const [inserted] = await this.db
      .insert(userConsents)
      .values({ userId, eventKey, ...input })
      .onConflictDoNothing({ target: userConsents.eventKey })
      .returning();
    if (inserted) return { status: 'created', row: inserted };

    const existing = await this.db.query.userConsents.findFirst({
      where: eq(userConsents.eventKey, eventKey),
    });
    if (!existing) throw new Error('consent event missing after conflict');
    const same =
      existing.userId === userId &&
      existing.consentType === input.consentType &&
      existing.documentVersion === input.documentVersion &&
      existing.event === input.event &&
      existing.source === input.source;
    return same ? { status: 'replayed', row: existing } : { status: 'key_reused' };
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
