/** Agendamentos, histórico e propostas de remarcação (DATABASE_SCHEMA §4.5, TASK-008). */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { businesses, businessLocations, items, priceType, staffMembers } from './businesses.js';
import { cities } from './geography.js';
import { disputeResolutionColumns } from './dispute-resolution.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const timestamps = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at').notNull().defaultNow(),
});

export const appointmentStatus = pgEnum('appointment_status', [
  'pending_provider',
  'confirmed',
  'on_the_way',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
  'no_show',
]);
export const appointmentBookingMode = pgEnum('appointment_booking_mode', [
  'instant',
  'manual_optional',
]);
export const directPaymentMethod = pgEnum('direct_payment_method', [
  'pix',
  'cash',
  'provider_card_machine',
  'other_direct',
]);
export const directPaymentStatus = pgEnum('direct_payment_status', [
  'pending',
  'reported_paid',
  'reported_refunded',
]);
export const rescheduleStatus = pgEnum('reschedule_proposal_status', [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'expired',
]);

/** A sobreposição é barrada por constraints de exclusão criadas em migration própria. */
export const appointments = pgTable(
  'appointments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    itemId: uuid('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'restrict' }),
    customerUserId: text('customer_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    staffMemberId: uuid('staff_member_id').references(() => staffMembers.id, {
      onDelete: 'restrict',
    }),
    status: appointmentStatus('status').notNull(),
    bookingMode: appointmentBookingMode('booking_mode').notNull(),
    confirmedAt: timestamptz('confirmed_at'),
    expiresAt: timestamptz('expires_at'),
    startsAt: timestamptz('starts_at').notNull(),
    /** Inclui duração e intervalo do serviço. */
    endsAt: timestamptz('ends_at').notNull(),
    businessTimezone: text('business_timezone').notNull(),
    itemNameSnapshot: text('item_name_snapshot').notNull(),
    durationMinutesSnapshot: integer('duration_minutes_snapshot').notNull(),
    bufferMinutesSnapshot: integer('buffer_minutes_snapshot').notNull(),
    priceTypeSnapshot: priceType('price_type_snapshot').notNull(),
    priceMinMinorSnapshot: integer('price_min_minor_snapshot'),
    priceMaxMinorSnapshot: integer('price_max_minor_snapshot'),
    priceNoteSnapshot: text('price_note_snapshot'),
    currency: text('currency').notNull(),
    businessNameSnapshot: text('business_name_snapshot').notNull(),
    customerNameSnapshot: text('customer_name_snapshot').notNull(),
    customerPhoneSnapshot: text('customer_phone_e164_snapshot'),
    staffNameSnapshot: text('staff_name_snapshot'),
    cancellationPolicySnapshot: text('cancellation_policy_snapshot'),
    locationId: uuid('location_id').references(() => businessLocations.id, {
      onDelete: 'restrict',
    }),
    locationAddressSnapshot: text('location_address_snapshot'),
    customerNotes: text('customer_notes'),
    cancellationReason: text('cancellation_reason'),
    cancelledAt: timestamptz('cancelled_at'),
    completedAt: timestamptz('completed_at'),
    noShowParty: text('no_show_party'),
    disputeReason: text('dispute_reason'),
    disputeOpenedByUserId: text('dispute_opened_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    disputeOpenedAt: timestamptz('dispute_opened_at'),
    ...disputeResolutionColumns(),
    paymentMethod: directPaymentMethod('payment_method').notNull(),
    paymentStatus: directPaymentStatus('payment_status').notNull().default('pending'),
    paymentReportedByUserId: text('payment_reported_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    paymentReportedAt: timestamptz('payment_reported_at'),
    idempotencyKey: text('idempotency_key'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('appointments_idempotency_key')
      .on(t.customerUserId, t.idempotencyKey)
      .where(sql`${t.idempotencyKey} IS NOT NULL`),
    index('appointments_business_idx').on(t.businessId, t.startsAt),
    index('appointments_customer_idx').on(t.customerUserId, t.startsAt),
    index('appointments_expiry_idx').on(t.status, t.expiresAt),
    check('appointments_range_check', sql`${t.endsAt} > ${t.startsAt}`),
    check(
      'appointments_no_show_check',
      sql`${t.noShowParty} IS NULL OR ${t.noShowParty} IN ('customer', 'provider')`,
    ),
    check(
      'appointments_payment_report_check',
      sql`${t.paymentStatus} = 'pending' OR (${t.paymentReportedByUserId} IS NOT NULL AND ${t.paymentReportedAt} IS NOT NULL)`,
    ),
  ],
);

/** Só recebe inserções. */
export const appointmentStatusHistory = pgTable(
  'appointment_status_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'restrict' }),
    fromStatus: appointmentStatus('from_status'),
    toStatus: appointmentStatus('to_status').notNull(),
    changedByUserId: text('changed_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    reason: text('reason'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [index('appointment_status_history_idx').on(t.appointmentId, t.createdAt)],
);

export const appointmentRescheduleProposals = pgTable(
  'appointment_reschedule_proposals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'restrict' }),
    proposedByUserId: text('proposed_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    proposedByRole: text('proposed_by_role').notNull(),
    proposedStartsAt: timestamptz('proposed_starts_at').notNull(),
    proposedEndsAt: timestamptz('proposed_ends_at').notNull(),
    proposedStaffMemberId: uuid('proposed_staff_member_id').references(() => staffMembers.id, {
      onDelete: 'restrict',
    }),
    status: rescheduleStatus('status').notNull().default('pending'),
    expiresAt: timestamptz('expires_at').notNull(),
    decidedByUserId: text('decided_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    decidedAt: timestamptz('decided_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('appointment_reschedule_pending_key')
      .on(t.appointmentId)
      .where(sql`${t.status} = 'pending'`),
    check('appointment_reschedule_range_check', sql`${t.proposedEndsAt} > ${t.proposedStartsAt}`),
  ],
);

/**
 * Regra única de pausa de novas reservas por cancelamentos e ausências do cliente, editável pelo admin.
 * Sem linha, valem os padrões do código. O PRD não fixa os números (decisão de 2026-12-17).
 */
export const bookingRestrictionRules = pgTable(
  'booking_restriction_rules',
  {
    id: integer('id').primaryKey().default(1),
    enabled: boolean('enabled').notNull().default(true),
    cancellationThreshold: integer('cancellation_threshold').notNull(),
    cancellationWindowDays: integer('cancellation_window_days').notNull(),
    noShowThreshold: integer('no_show_threshold').notNull(),
    noShowWindowDays: integer('no_show_window_days').notNull(),
    pauseDays: integer('pause_days').notNull(),
    updatedByUserId: text('updated_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    check('booking_restriction_rules_single_check', sql`${t.id} = 1`),
    check(
      'booking_restriction_rules_range_check',
      sql`${t.cancellationThreshold} BETWEEN 1 AND 50 AND ${t.noShowThreshold} BETWEEN 1 AND 50 AND ${t.cancellationWindowDays} BETWEEN 1 AND 365 AND ${t.noShowWindowDays} BETWEEN 1 AND 365 AND ${t.pauseDays} BETWEEN 1 AND 90`,
    ),
  ],
);

/** O que foi marcado (ADR 0027). Produto sem duração entra como extra do horário. */
export const appointmentItems = pgTable(
  'appointment_items',
  {
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    itemId: uuid('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'restrict' }),
    itemNameSnapshot: text('item_name_snapshot').notNull(),
    quantity: integer('quantity').notNull(),
    /** Por unidade; zero para o que não ocupa agenda. */
    durationMinutesSnapshot: integer('duration_minutes_snapshot').notNull(),
    priceTypeSnapshot: priceType('price_type_snapshot').notNull(),
    priceMinMinorSnapshot: integer('price_min_minor_snapshot'),
    priceMaxMinorSnapshot: integer('price_max_minor_snapshot'),
    priceNoteSnapshot: text('price_note_snapshot'),
  },
  (t) => [
    primaryKey({ columns: [t.appointmentId, t.itemId] }),
    index('appointment_items_item_idx').on(t.itemId),
    check('appointment_items_quantity_check', sql`${t.quantity} BETWEEN 1 AND 99`),
    check('appointment_items_duration_check', sql`${t.durationMinutesSnapshot} >= 0`),
  ],
);
