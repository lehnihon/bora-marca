/** Sessões temporárias e posições consentidas (DATABASE_SCHEMA §4.9, TASK-012). */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { appointments } from './appointments.js';
import { user } from './auth.generated.js';
import { orders } from './orders.js';
import { serviceRequests } from './service-requests.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const trackingStatus = pgEnum('tracking_status', [
  'inactive',
  'active',
  'arrived',
  'completed',
  'cancelled',
  'expired',
]);

export const trackingSessions = pgTable(
  'tracking_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appointmentId: uuid('appointment_id').references(() => appointments.id, {
      onDelete: 'cascade',
    }),
    serviceRequestId: uuid('service_request_id').references(() => serviceRequests.id, {
      onDelete: 'cascade',
    }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'cascade' }),
    status: trackingStatus('status').notNull().default('inactive'),
    createdByUserId: text('created_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    consentGrantedByUserId: text('consent_granted_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    consentedAt: timestamptz('consented_at'),
    consentVersion: text('consent_version'),
    consentRevokedAt: timestamptz('consent_revoked_at'),
    revocationReason: text('revocation_reason'),
    startedAt: timestamptz('started_at'),
    endedAt: timestamptz('ended_at'),
    lastPointAt: timestamptz('last_point_at'),
    expiresAt: timestamptz('expires_at').notNull(),
    accessExpiresAt: timestamptz('access_expires_at'),
    retentionUntil: timestamptz('retention_until'),
    version: integer('version').notNull().default(1),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    check(
      'tracking_exactly_one_source',
      sql`num_nonnulls(${t.appointmentId}, ${t.serviceRequestId}, ${t.orderId}) = 1`,
    ),
    check(
      'tracking_active_consent',
      sql`${t.status} <> 'active' OR (${t.consentedAt} IS NOT NULL AND ${t.consentVersion} IS NOT NULL AND ${t.startedAt} IS NOT NULL)`,
    ),
    check(
      'tracking_terminal_ended',
      sql`${t.status} IN ('inactive', 'active') OR ${t.endedAt} IS NOT NULL`,
    ),
    uniqueIndex('tracking_appointment_uq')
      .on(t.appointmentId)
      .where(sql`${t.appointmentId} IS NOT NULL`),
    uniqueIndex('tracking_request_uq')
      .on(t.serviceRequestId)
      .where(sql`${t.serviceRequestId} IS NOT NULL`),
    uniqueIndex('tracking_order_uq')
      .on(t.orderId)
      .where(sql`${t.orderId} IS NOT NULL`),
    index('tracking_status_expires_idx').on(t.status, t.expiresAt),
  ],
);

export const trackingPoints = pgTable(
  'tracking_points',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('tracking_session_id')
      .notNull()
      .references(() => trackingSessions.id, { onDelete: 'cascade' }),
    sequenceNo: integer('sequence_no').notNull(),
    clientEventId: uuid('client_event_id').notNull(),
    recordedAt: timestamptz('recorded_at').notNull(),
    latitude: numeric('latitude', { precision: 8, scale: 6, mode: 'number' }).notNull(),
    longitude: numeric('longitude', { precision: 9, scale: 6, mode: 'number' }).notNull(),
    accuracyM: integer('accuracy_m').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('tracking_points_sequence_uq').on(t.sessionId, t.sequenceNo),
    uniqueIndex('tracking_points_event_uq').on(t.sessionId, t.clientEventId),
    check('tracking_points_latitude_check', sql`${t.latitude} BETWEEN -90 AND 90`),
    check('tracking_points_longitude_check', sql`${t.longitude} BETWEEN -180 AND 180`),
    check('tracking_points_accuracy_check', sql`${t.accuracyM} >= 0`),
  ],
);

/** Janela de leitura excepcional do suporte; a justificativa também fica na auditoria. */
export const trackingAccessGrants = pgTable(
  'tracking_access_grants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('tracking_session_id')
      .notNull()
      .references(() => trackingSessions.id, { onDelete: 'cascade' }),
    grantedToUserId: text('granted_to_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    caseReference: text('case_reference').notNull(),
    justification: text('justification').notNull(),
    expiresAt: timestamptz('expires_at').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [index('tracking_access_grants_session_idx').on(t.sessionId)],
);
