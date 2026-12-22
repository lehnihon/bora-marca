import { pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { businesses } from './businesses.js';

/** Atalhos privados do usuário (FR-CATALOG-012). */
export const favorites = pgTable(
  'favorites',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.businessId] })],
);
