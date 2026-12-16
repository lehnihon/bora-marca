/** Planos sem cobrança automática (DATABASE_SCHEMA §4.12, TASK-013). `free` é o padrão sem linha. */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { businesses } from './businesses.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const planAudience = pgEnum('plan_audience', ['professional', 'customer']);
export const planStatus = pgEnum('plan_status', ['active', 'inactive']);
export const subscriptionStatus = pgEnum('subscription_status', [
  'trialing',
  'active',
  'comped',
  'expired',
  'cancelled',
]);
export const subscriptionSource = pgEnum('subscription_source', [
  'free_default',
  'manual_grant',
  'promotional_grant',
]);

export const plans = pgTable(
  'plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    audience: planAudience('audience').notNull(),
    status: planStatus('status').notNull().default('active'),
  },
  (t) => [
    uniqueIndex('plans_code_audience_key').on(t.code, t.audience),
    uniqueIndex('plans_id_audience_key').on(t.id, t.audience),
  ],
);

export const planFeatures = pgTable(
  'plan_features',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'restrict' }),
    featureKey: text('feature_key').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    numericLimit: real('numeric_limit'),
  },
  (t) => [
    uniqueIndex('plan_features_key').on(t.planId, t.featureKey),
    check('plan_features_limit_check', sql`${t.numericLimit} IS NULL OR ${t.numericLimit} >= 0`),
  ],
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    planId: uuid('plan_id').notNull(),
    audience: planAudience('audience').notNull(),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'restrict' }),
    status: subscriptionStatus('status').notNull(),
    source: subscriptionSource('source').notNull(),
    startsAt: timestamptz('starts_at').notNull(),
    currentPeriodStart: timestamptz('current_period_start').notNull(),
    currentPeriodEnd: timestamptz('current_period_end').notNull(),
    grantedByUserId: text('granted_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    grantReason: text('grant_reason'),
    cancelledAt: timestamptz('cancelled_at'),
    cancellationReason: text('cancellation_reason'),
    version: integer('version').notNull().default(1),
  },
  (t) => [
    foreignKey({
      name: 'subscriptions_plan_fk',
      columns: [t.planId, t.audience],
      foreignColumns: [plans.id, plans.audience],
    }).onDelete('restrict'),
    uniqueIndex('subscriptions_business_live_key')
      .on(t.businessId)
      .where(
        sql`${t.audience} = 'professional' AND ${t.status} IN ('trialing', 'active', 'comped')`,
      ),
    uniqueIndex('subscriptions_customer_live_key')
      .on(t.userId)
      .where(sql`${t.audience} = 'customer' AND ${t.status} IN ('trialing', 'active', 'comped')`),
    index('subscriptions_user_idx').on(t.userId),
    check(
      'subscriptions_business_check',
      sql`(${t.audience} = 'professional') = (${t.businessId} IS NOT NULL)`,
    ),
    check(
      'subscriptions_period_check',
      sql`${t.startsAt} <= ${t.currentPeriodStart} AND ${t.currentPeriodStart} < ${t.currentPeriodEnd}`,
    ),
  ],
);
