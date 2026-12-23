/** Outbox, notificações, entregas, preferências e tokens (DATABASE_SCHEMA §4.8, TASK-007). */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { cities } from './geography.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const timestamps = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at').notNull().defaultNow(),
});

export const notificationChannel = pgEnum('notification_channel', ['push', 'email']);
export const notificationType = pgEnum('notification_type', [
  'security',
  'appointment_update',
  'appointment_reminder',
  'service_request_update',
  'quote_update',
  'quote_request_opportunity',
  'order_update',
  'tracking_update',
  'review_request',
  'gamification_update',
  'plan_update',
  'marketing',
]);
export const notificationStatus = pgEnum('notification_status', [
  'queued',
  'processing',
  'sent',
  'partially_sent',
  'failed',
  'cancelled',
]);
export const deliveryStatus = pgEnum('notification_delivery_status', [
  'pending',
  'retrying',
  'sending',
  'sent',
  'delivered',
  'failed',
  'suppressed',
]);
export const outboxStatus = pgEnum('outbox_status', [
  'pending',
  'processing',
  'published',
  'failed',
]);
export const devicePlatform = pgEnum('device_platform', ['ios', 'android', 'web']);

export const outboxEvents = pgTable(
  'outbox_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventType: text('event_type').notNull(),
    aggregateType: text('aggregate_type').notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    cityId: uuid('city_id').references(() => cities.id, { onDelete: 'restrict' }),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    status: outboxStatus('status').notNull().default('pending'),
    availableAt: timestamptz('available_at').notNull().defaultNow(),
    attemptCount: integer('attempt_count').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(5),
    lockedAt: timestamptz('locked_at'),
    lockedBy: text('locked_by'),
    publishedAt: timestamptz('published_at'),
    lastErrorCode: text('last_error_code'),
    ...timestamps(),
  },
  (t) => [index('outbox_events_due_idx').on(t.status, t.availableAt)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    notificationType: notificationType('notification_type').notNull(),
    cityId: uuid('city_id').references(() => cities.id, { onDelete: 'restrict' }),
    isCritical: boolean('is_critical').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    data: jsonb('data').$type<Record<string, string>>().notNull(),
    deduplicationKey: text('deduplication_key').notNull(),
    status: notificationStatus('status').notNull().default('queued'),
    scheduledFor: timestamptz('scheduled_for').notNull(),
    /** Quando a pessoa marcou como lido na caixa; não diz nada sobre o push. */
    readAt: timestamptz('read_at'),
    ...timestamps(),
  },
  (t) => [
    index('notifications_unread_idx')
      .on(t.userId)
      .where(sql`${t.readAt} is null`),
    uniqueIndex('notifications_dedup_key').on(t.userId, t.notificationType, t.deduplicationKey),
    index('notifications_inbox_idx').on(t.userId, t.createdAt),
  ],
);

export const deviceTokens = pgTable(
  'device_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    platform: devicePlatform('platform').notNull(),
    providerKey: text('provider_key').notNull(),
    tokenHash: text('token_hash').notNull(),
    tokenCiphertext: text('token_ciphertext').notNull(),
    deviceName: text('device_name'),
    lastSeenAt: timestamptz('last_seen_at').notNull().defaultNow(),
    revokedAt: timestamptz('revoked_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('device_tokens_provider_hash_key').on(t.providerKey, t.tokenHash),
    index('device_tokens_user_idx').on(t.userId),
  ],
);

export const notificationDeliveries = pgTable(
  'notification_deliveries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    notificationId: uuid('notification_id')
      .notNull()
      .references(() => notifications.id, { onDelete: 'restrict' }),
    channel: notificationChannel('channel').notNull(),
    deviceTokenId: uuid('device_token_id').references(() => deviceTokens.id, {
      onDelete: 'restrict',
    }),
    destinationCiphertext: text('destination_ciphertext'),
    destinationMasked: text('destination_masked'),
    providerKey: text('provider_key').notNull(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    providerMessageId: text('provider_message_id'),
    status: deliveryStatus('status').notNull().default('pending'),
    attemptCount: integer('attempt_count').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull(),
    nextAttemptAt: timestamptz('next_attempt_at').notNull(),
    lastErrorCode: text('last_error_code'),
    sentAt: timestamptz('sent_at'),
    deliveredAt: timestamptz('delivered_at'),
    ...timestamps(),
  },
  (t) => [
    index('notification_deliveries_due_idx').on(t.status, t.nextAttemptAt),
    index('notification_deliveries_notification_idx').on(t.notificationId),
    check(
      'notification_delivery_target_check',
      sql`(${t.channel} = 'push' AND ${t.deviceTokenId} IS NOT NULL) OR (${t.channel} = 'email' AND ${t.deviceTokenId} IS NULL AND ${t.destinationCiphertext} IS NOT NULL)`,
    ),
  ],
);

export const notificationPreferences = pgTable(
  'notification_preferences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    notificationType: notificationType('notification_type').notNull(),
    channel: notificationChannel('channel').notNull(),
    enabled: boolean('enabled').notNull(),
    reminderOffsetsMinutes: integer('reminder_offsets_minutes').array(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('notification_preferences_key').on(t.userId, t.notificationType, t.channel),
    check(
      'notification_preferences_reminder_offsets_check',
      sql`(${t.notificationType} = 'appointment_reminder' AND ${t.reminderOffsetsMinutes} IS NOT NULL AND cardinality(${t.reminderOffsetsMinutes}) > 0 AND 0 < ALL(${t.reminderOffsetsMinutes})) OR (${t.notificationType} <> 'appointment_reminder' AND ${t.reminderOffsetsMinutes} IS NULL)`,
    ),
  ],
);
