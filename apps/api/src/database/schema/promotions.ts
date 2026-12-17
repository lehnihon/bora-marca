/** Promoções profissionais e denúncias (DATABASE_SCHEMA §4.14, TASK-029). Sem aprovação prévia. */
import { sql } from 'drizzle-orm';
import {
  boolean,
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
import { businesses, categories, products, services } from './businesses.js';
import { cities } from './geography.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const promotionKind = pgEnum('promotion_kind', ['service', 'product', 'custom']);
export const promotionPostStatus = pgEnum('promotion_post_status', [
  'draft',
  'active',
  'paused',
  'ended',
  'expired',
  'removed',
]);
export const promotionReportReason = pgEnum('promotion_report_reason', [
  'spam',
  'misleading_offer',
  'prohibited_content',
  'personal_data',
  'other',
]);
export const promotionReportStatus = pgEnum('promotion_report_status', [
  'open',
  'under_review',
  'resolved',
  'dismissed',
]);

export const promotionPosts = pgTable(
  'promotion_posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    createdByUserId: text('created_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    kind: promotionKind('promotion_kind').notNull(),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'restrict' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    offerTerms: text('offer_terms'),
    status: promotionPostStatus('status').notNull(),
    startsAt: timestamptz('starts_at').notNull(),
    endsAt: timestamptz('ends_at').notNull(),
    publishedAt: timestamptz('published_at').notNull(),
    pausedAt: timestamptz('paused_at'),
    endedAt: timestamptz('ended_at'),
    removedAt: timestamptz('removed_at'),
    removalReason: text('removal_reason'),
    removedByUserId: text('removed_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    /** Pausa da moderação: o negócio não retoma. */
    moderationHold: boolean('moderation_hold').notNull().default(false),
    idempotencyKey: text('idempotency_key').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('promotion_posts_idempotency_key').on(t.createdByUserId, t.idempotencyKey),
    index('promotion_posts_business_idx').on(t.businessId, t.createdAt.desc()),
    index('promotion_posts_home_idx').on(t.cityId, t.status, t.endsAt),
    check(
      'promotion_posts_period_check',
      sql`${t.endsAt} > ${t.startsAt} AND ${t.endsAt} <= ${t.startsAt} + interval '30 days'`,
    ),
    check(
      'promotion_posts_link_check',
      sql`(${t.kind} = 'service' AND ${t.serviceId} IS NOT NULL AND ${t.productId} IS NULL)
        OR (${t.kind} = 'product' AND ${t.productId} IS NOT NULL AND ${t.serviceId} IS NULL)
        OR (${t.kind} = 'custom' AND ${t.serviceId} IS NULL AND ${t.productId} IS NULL)`,
    ),
    check(
      'promotion_posts_removal_check',
      sql`${t.status} <> 'removed' OR (${t.removalReason} IS NOT NULL AND ${t.removedByUserId} IS NOT NULL)`,
    ),
  ],
);

export const promotionReports = pgTable(
  'promotion_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    promotionPostId: uuid('promotion_post_id')
      .notNull()
      .references(() => promotionPosts.id, { onDelete: 'restrict' }),
    reporterUserId: text('reporter_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    reason: promotionReportReason('reason').notNull(),
    details: text('details'),
    status: promotionReportStatus('status').notNull().default('open'),
    resolutionNotes: text('resolution_notes'),
    reviewedByUserId: text('reviewed_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    reviewedAt: timestamptz('reviewed_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('promotion_reports_open_key')
      .on(t.promotionPostId, t.reporterUserId)
      .where(sql`${t.status} IN ('open', 'under_review')`),
    index('promotion_reports_status_idx').on(t.status, t.createdAt),
  ],
);
