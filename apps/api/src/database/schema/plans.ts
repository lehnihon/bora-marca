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
  'paid',
]);

export const planPriceStatus = pgEnum('plan_price_status', ['active', 'archived']);
export const billingCheckoutStatus = pgEnum('billing_checkout_status', [
  'pending',
  'completed',
  'expired',
  'cancelled',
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
    /** Cobrança recorrente (ADR 0018); nulos nas concessões manuais. */
    providerSubscriptionId: text('provider_subscription_id'),
    providerCheckoutId: text('provider_checkout_id'),
    planPriceId: uuid('plan_price_id'),
    /** Última cobrança recusada; o direito segue até o fim do período já pago. */
    paymentFailedAt: timestamptz('payment_failed_at'),
    /** Pedido de cancelamento: o direito segue até o fim do período e não renova. */
    cancelRequestedAt: timestamptz('cancel_requested_at'),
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
    uniqueIndex('subscriptions_provider_key')
      .on(t.providerSubscriptionId)
      .where(sql`${t.providerSubscriptionId} IS NOT NULL`),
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

/** Preço mensal de cada plano, em centavos. Editar arquiva o vigente e cria outro (histórico preservado). */
export const planPrices = pgTable(
  'plan_prices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'restrict' }),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull().default('BRL'),
    cycle: text('cycle').notNull().default('monthly'),
    providerProductId: text('provider_product_id'),
    status: planPriceStatus('status').notNull().default('active'),
    createdByUserId: text('created_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('plan_prices_active_key')
      .on(t.planId)
      .where(sql`${t.status} = 'active'`),
    check('plan_prices_amount_check', sql`${t.amountMinor} >= 100`),
    check('plan_prices_currency_check', sql`${t.currency} = 'BRL' AND ${t.cycle} = 'monthly'`),
  ],
);

export const providerCustomers = pgTable('provider_customers', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'restrict' }),
  providerCustomerId: text('provider_customer_id').notNull(),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

/** Checkout aberto antes do primeiro pagamento; evita dois em paralelo para o mesmo titular/negócio. */
export const billingCheckouts = pgTable(
  'billing_checkouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'restrict' }),
    planPriceId: uuid('plan_price_id')
      .notNull()
      .references(() => planPrices.id, { onDelete: 'restrict' }),
    providerCheckoutId: text('provider_checkout_id').notNull(),
    url: text('url').notNull(),
    status: billingCheckoutStatus('status').notNull().default('pending'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('billing_checkouts_provider_key').on(t.providerCheckoutId),
    uniqueIndex('billing_checkouts_pending_holder_key')
      .on(
        t.userId,
        t.planId,
        sql`coalesce(${t.businessId}, '00000000-0000-0000-0000-000000000000')`,
      )
      .where(sql`${t.status} = 'pending'`),
  ],
);

/** Um registro por evento recebido, para deduplicar reenvios. Sem o corpo do evento. */
export const billingWebhookEvents = pgTable('billing_webhook_events', {
  providerEventId: text('provider_event_id').primaryKey(),
  event: text('event').notNull(),
  outcome: text('outcome').notNull(),
  receivedAt: timestamptz('received_at').notNull().defaultNow(),
});

/**
 * Capacidade temporária da plataforma para um negócio (ex.: 2 fotos extras por 7 dias). Não é cupom, crédito de
 * ação nem resgate (ADR 0013); o limite de 2 e o prazo de 7 dias são checados no banco.
 */
export const entitlementGrants = pgTable(
  'entitlement_grants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    featureKey: text('feature_key').notNull(),
    amount: integer('amount').notNull(),
    startsAt: timestamptz('starts_at').notNull(),
    endsAt: timestamptz('ends_at').notNull(),
    grantedByUserId: text('granted_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    reason: text('reason').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('entitlement_grants_business_idx').on(t.businessId, t.endsAt),
    check('entitlement_grants_feature_check', sql`${t.featureKey} = 'profile_photo_bonus'`),
    check('entitlement_grants_amount_check', sql`${t.amount} BETWEEN 1 AND 2`),
    check(
      'entitlement_grants_period_check',
      sql`${t.endsAt} > ${t.startsAt} AND ${t.endsAt} <= ${t.startsAt} + interval '7 days'`,
    ),
  ],
);
