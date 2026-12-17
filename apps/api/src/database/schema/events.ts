import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';

/**
 * Registro mínimo de eventos de produto (ADR 0019): só o nome, quem e sobre o quê. Sem texto de mensagem, telefone
 * nem outro dado pessoal; nunca altera uma contratação.
 */
export const appEvents = pgTable(
  'app_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    event: text('event').notNull(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    subjectType: text('subject_type').notNull(),
    subjectId: uuid('subject_id').notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // No máximo um registro por pessoa, evento e assunto: repetir o clique não infla a contagem.
    uniqueIndex('app_events_once_key').on(t.event, t.userId, t.subjectType, t.subjectId),
    index('app_events_event_idx').on(t.event, t.occurredAt),
    check('app_events_event_check', sql`${t.event} IN ('whatsapp_shortcut_opened')`),
    check(
      'app_events_subject_check',
      sql`${t.subjectType} IN ('appointment', 'service_request', 'order')`,
    ),
  ],
);
