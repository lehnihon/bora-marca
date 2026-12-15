import { Inject, Injectable } from '@nestjs/common';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { auditLogs } from '../../database/schema/index.js';

/** Chaves nunca gravadas em `before_data`/`after_data` (DATABASE_SCHEMA §4.13). */
const REDACTED_KEYS =
  /pass(word)?|token|secret|otp|cookie|session|authorization|latitude|longitude|coordinates/i;

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, inner]) => [
        key,
        REDACTED_KEYS.test(key) ? '[redacted]' : redact(inner),
      ]),
    );
  }
  return value;
}

export interface AuditEntry {
  readonly actorUserId: string | null;
  readonly actorType: 'user' | 'admin' | 'system';
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly requestId?: string | undefined;
  readonly before?: unknown;
  readonly after?: unknown;
  readonly reason?: string | undefined;
}

@Injectable()
export class AuditLogRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Grava na transação recebida para que a auditoria nunca diverja da mudança auditada. */
  async record(entry: AuditEntry, tx: DbOrTx = this.db): Promise<void> {
    await tx.insert(auditLogs).values({
      actorUserId: entry.actorUserId,
      actorType: entry.actorType,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      requestId: entry.requestId ?? null,
      beforeData: entry.before === undefined ? null : redact(entry.before),
      afterData: entry.after === undefined ? null : redact(entry.after),
      reason: entry.reason ?? null,
    });
  }
}
