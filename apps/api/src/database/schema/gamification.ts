/** Livro-razão de pontos e níveis (DATABASE_SCHEMA §4.11, TASK-011). Append-only: estorno é novo lançamento. */
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { entitlementGrants } from './plans.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const pointTransactionType = pgEnum('point_transaction_type', [
  'earn',
  'expire',
  'adjustment',
  'reversal',
]);

export const pointTransactions = pgTable(
  'point_transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    points: integer('points').notNull(),
    transactionType: pointTransactionType('transaction_type').notNull(),
    eventType: text('event_type').notNull(),
    ruleVersion: integer('rule_version').notNull().default(1),
    /** Derivada da origem e da regra: a unique impede prêmio em dobro. */
    sourceEventKey: text('source_event_key').notNull(),
    /** Instante do fato de origem, que decide o limite mensal. */
    occurredAt: timestamptz('occurred_at').notNull(),
    reversesTransactionId: uuid('reverses_transaction_id').references(
      (): AnyPgColumn => pointTransactions.id,
      { onDelete: 'restrict' },
    ),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('point_transactions_source_key').on(t.userId, t.sourceEventKey),
    uniqueIndex('point_transactions_reverses_key').on(t.reversesTransactionId),
    index('point_transactions_user_idx').on(t.userId, t.createdAt.desc()),
    check('point_transactions_points_check', sql`${t.points} <> 0`),
    check(
      'point_transactions_reversal_check',
      sql`(${t.transactionType} = 'reversal') = (${t.reversesTransactionId} IS NOT NULL)`,
    ),
  ],
);

export const levels = pgTable(
  'levels',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    minimumLifetimePoints: integer('minimum_lifetime_points').notNull(),
    creditBonus: integer('credit_bonus').notNull().default(0),
    sortOrder: integer('sort_order').notNull().unique(),
  },
  (t) => [
    check('levels_minimum_check', sql`${t.minimumLifetimePoints} >= 0 AND ${t.creditBonus} >= 0`),
  ],
);

/** Primeira conquista de cada nível: o fato que `TASK-027` consome para o crédito permanente. */
export const levelAchievements = pgTable(
  'level_achievements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    levelId: uuid('level_id')
      .notNull()
      .references(() => levels.id, { onDelete: 'restrict' }),
    achievedAt: timestamptz('achieved_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('level_achievements_key').on(t.userId, t.levelId)],
);

/**
 * Liberação temporária de fornecedor ao alcançar o nível 3: vale 30 dias e permite ativar 2 fotos extras por 7 dias
 * em um negócio que a pessoa administra. Uma por pessoa e nível; ativar guarda a concessão que ela gerou.
 */
export const providerUnlocks = pgTable(
  'provider_unlocks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    levelId: uuid('level_id')
      .notNull()
      .references(() => levels.id, { onDelete: 'restrict' }),
    expiresAt: timestamptz('expires_at').notNull(),
    activatedAt: timestamptz('activated_at'),
    grantId: uuid('grant_id').references(() => entitlementGrants.id, { onDelete: 'restrict' }),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('provider_unlocks_user_level_key').on(t.userId, t.levelId),
    check(
      'provider_unlocks_activation_check',
      sql`(${t.activatedAt} IS NULL) = (${t.grantId} IS NULL) AND ${t.expiresAt} > ${t.createdAt}`,
    ),
  ],
);
