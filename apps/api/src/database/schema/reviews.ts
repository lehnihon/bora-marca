/** Avaliações só de contratação concluída (DATABASE_SCHEMA §4.10, TASK-011). */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { appointments } from './appointments.js';
import { user } from './auth.generated.js';
import { businesses } from './businesses.js';
import { orders } from './orders.js';
import { serviceRequests } from './service-requests.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const reviewStatus = pgEnum('review_status', ['published', 'hidden', 'removed']);
export const reviewAppealDecision = pgEnum('review_appeal_decision', ['restored', 'upheld']);
export const reviewReportReason = pgEnum('review_report_reason', [
  'spam',
  'offensive',
  'harassment',
  'discrimination',
  'personal_data',
  'conflict_of_interest',
  'not_related_to_engagement',
  'fake',
  'other',
]);
export const reviewReportStatus = pgEnum('review_report_status', [
  'open',
  'under_review',
  'resolved',
  'dismissed',
]);

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorUserId: text('author_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    appointmentId: uuid('appointment_id').references(() => appointments.id, {
      onDelete: 'restrict',
    }),
    serviceRequestId: uuid('service_request_id').references(() => serviceRequests.id, {
      onDelete: 'restrict',
    }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'restrict' }),
    rating: smallint('rating').notNull(),
    comment: text('comment'),
    status: reviewStatus('status').notNull().default('published'),
    currentRevision: integer('current_revision').notNull().default(1),
    submittedAt: timestamptz('submitted_at').notNull().defaultNow(),
    editableUntil: timestamptz('editable_until').notNull(),
    moderationReason: text('moderation_reason'),
    moderatedByUserId: text('moderated_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    moderatedAt: timestamptz('moderated_at'),
    appealReason: text('appeal_reason'),
    appealedAt: timestamptz('appealed_at'),
    appealDecision: reviewAppealDecision('appeal_decision'),
    appealDecisionReason: text('appeal_decision_reason'),
    appealDecidedAt: timestamptz('appeal_decided_at'),
  },
  (t) => [
    uniqueIndex('reviews_appointment_key').on(t.appointmentId),
    uniqueIndex('reviews_service_request_key').on(t.serviceRequestId),
    uniqueIndex('reviews_order_key').on(t.orderId),
    index('reviews_business_idx').on(t.businessId, t.submittedAt.desc()),
    check('reviews_rating_check', sql`${t.rating} BETWEEN 1 AND 5`),
    check(
      'reviews_exactly_one_source',
      sql`num_nonnulls(${t.appointmentId}, ${t.serviceRequestId}, ${t.orderId}) = 1`,
    ),
  ],
);

export const reviewRevisions = pgTable(
  'review_revisions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'restrict' }),
    revisionNumber: integer('revision_number').notNull(),
    rating: smallint('rating').notNull(),
    comment: text('comment'),
    editedByUserId: text('edited_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('review_revisions_key').on(t.reviewId, t.revisionNumber)],
);

export const reviewReports = pgTable(
  'review_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'restrict' }),
    reporterUserId: text('reporter_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    reason: reviewReportReason('reason').notNull(),
    details: text('details'),
    status: reviewReportStatus('status').notNull().default('open'),
    resolutionNotes: text('resolution_notes'),
    reviewedByUserId: text('reviewed_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    reviewedAt: timestamptz('reviewed_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('review_reports_open_key')
      .on(t.reviewId, t.reporterUserId)
      .where(sql`${t.status} IN ('open', 'under_review')`),
    index('review_reports_queue_idx').on(t.status, t.createdAt),
  ],
);
