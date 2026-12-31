/** Lotes e consumos de créditos de ação (DATABASE_SCHEMA §4.6, TASK-027). O saldo é sempre calculado. */
import { sql } from 'drizzle-orm';
import {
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
import { levels } from './gamification.js';
import { promotionPosts } from './promotions.js';
import { subscriptions } from './plans.js';
import { serviceRequests } from './service-requests.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const creditSource = pgEnum('credit_source', [
  'free_initial',
  'level_up',
  'paid_monthly',
  'admin_adjustment',
  'free_monthly',
  'level_monthly',
]);
export const creditGrantStatus = pgEnum('credit_grant_status', ['active', 'revoked']);
export const creditActionType = pgEnum('credit_action_type', [
  'quote_request',
  'promotion_publish',
]);

export const creditGrants = pgTable(
  'credit_grants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    source: creditSource('source').notNull(),
    levelId: uuid('level_id').references(() => levels.id, { onDelete: 'restrict' }),
    referenceSubscriptionId: uuid('reference_subscription_id').references(() => subscriptions.id, {
      onDelete: 'restrict',
    }),
    periodStart: timestamptz('period_start'),
    periodEnd: timestamptz('period_end'),
    quantity: integer('quantity').notNull(),
    consumedQuantity: integer('consumed_quantity').notNull().default(0),
    status: creditGrantStatus('status').notNull().default('active'),
    grantedByUserId: text('granted_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    reason: text('reason'),
    /** Identidade idempotente da origem (nível, mês ou chave do ajuste). */
    sourceEventKey: text('source_event_key').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('credit_grants_source_key').on(t.userId, t.sourceEventKey),
    check(
      'credit_grants_quantity_check',
      sql`${t.quantity} >= 0 AND ${t.consumedQuantity} >= 0 AND ${t.consumedQuantity} <= ${t.quantity}`,
    ),
    check(
      'credit_grants_level_check',
      sql`(${t.source} = 'level_up') = (${t.levelId} IS NOT NULL)`,
    ),
    check(
      'credit_grants_period_check',
      sql`(${t.source} = 'paid_monthly') = (${t.periodStart} IS NOT NULL AND ${t.periodEnd} IS NOT NULL)`,
    ),
    check(
      'credit_grants_admin_check',
      sql`${t.source} <> 'admin_adjustment' OR (${t.grantedByUserId} IS NOT NULL AND ${t.reason} IS NOT NULL)`,
    ),
  ],
);

export const creditConsumptions = pgTable(
  'credit_consumptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    grantId: uuid('grant_id')
      .notNull()
      .references(() => creditGrants.id, { onDelete: 'restrict' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    actionType: creditActionType('action_type').notNull(),
    serviceRequestId: uuid('service_request_id').references(() => serviceRequests.id, {
      onDelete: 'restrict',
    }),
    promotionPostId: uuid('promotion_post_id').references(() => promotionPosts.id, {
      onDelete: 'restrict',
    }),
    quantity: integer('quantity').notNull().default(1),
    consumedAt: timestamptz('consumed_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('credit_consumptions_request_key').on(t.serviceRequestId),
    uniqueIndex('credit_consumptions_promotion_key').on(t.promotionPostId),
    index('credit_consumptions_user_idx').on(t.userId, t.consumedAt),
    check('credit_consumptions_quantity_check', sql`${t.quantity} = 1`),
    check(
      'credit_consumptions_action_check',
      sql`(${t.actionType} = 'quote_request' AND ${t.serviceRequestId} IS NOT NULL AND ${t.promotionPostId} IS NULL)
        OR (${t.actionType} = 'promotion_publish' AND ${t.promotionPostId} IS NOT NULL AND ${t.serviceRequestId} IS NULL)`,
    ),
  ],
);
