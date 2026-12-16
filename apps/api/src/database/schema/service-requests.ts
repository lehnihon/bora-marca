/** Pedidos sob demanda e orçamentos do modo direto (DATABASE_SCHEMA §4.6, TASK-009). */
import { sql } from 'drizzle-orm';
import {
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

import { directPaymentMethod, directPaymentStatus } from './appointments.js';
import { user } from './auth.generated.js';
import { businesses, categories, services } from './businesses.js';
import { cities } from './geography.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const timestamps = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at').notNull().defaultNow(),
});

export const serviceRequestStatus = pgEnum('service_request_status', [
  'submitted',
  'viewed',
  'quoted',
  'accepted',
  'in_progress',
  'completed',
  'declined',
  'cancelled',
  'expired',
]);
export const requestUrgency = pgEnum('request_urgency', ['flexible', 'standard', 'urgent']);
export const serviceRequestContext = pgEnum('service_request_context', [
  'general',
  'home_service',
  'ride_like',
]);
export const quoteStatus = pgEnum('quote_status', [
  'sent',
  'accepted',
  'rejected',
  'withdrawn',
  'expired',
  'superseded',
]);

export interface AddressSnapshot {
  readonly line: string;
  readonly district: string;
}

export const serviceRequests = pgTable(
  'service_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    customerUserId: text('customer_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'restrict' }),
    description: text('description').notNull(),
    urgency: requestUrgency('urgency').notNull(),
    contextType: serviceRequestContext('context_type').notNull(),
    serviceAddress: jsonb('service_address_snapshot').$type<AddressSnapshot>(),
    destinationAddress: jsonb('destination_address_snapshot').$type<AddressSnapshot>(),
    preferredDate: text('preferred_date'),
    preferredTimezone: text('preferred_timezone').notNull(),
    status: serviceRequestStatus('status').notNull().default('submitted'),
    acceptedQuoteId: uuid('accepted_quote_id'),
    paymentMethod: directPaymentMethod('payment_method'),
    paymentStatus: directPaymentStatus('payment_status').notNull().default('pending'),
    onTheWayAt: timestamptz('on_the_way_at'),
    arrivedAt: timestamptz('arrived_at'),
    completedAt: timestamptz('completed_at'),
    expiresAt: timestamptz('expires_at').notNull(),
    statusReason: text('status_reason'),
    disputeReason: text('dispute_reason'),
    disputeOpenedByUserId: text('dispute_opened_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    disputeOpenedAt: timestamptz('dispute_opened_at'),
    businessNameSnapshot: text('business_name_snapshot').notNull(),
    categoryNameSnapshot: text('category_name_snapshot').notNull(),
    serviceNameSnapshot: text('service_name_snapshot'),
    customerNameSnapshot: text('customer_name_snapshot').notNull(),
    customerPhoneSnapshot: text('customer_phone_e164_snapshot'),
    idempotencyKey: text('idempotency_key').notNull(),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('service_requests_idempotency_key').on(t.customerUserId, t.idempotencyKey),
    index('service_requests_customer_idx').on(t.customerUserId, t.createdAt.desc()),
    index('service_requests_business_idx').on(t.businessId, t.createdAt.desc()),
    index('service_requests_expiry_idx')
      .on(t.expiresAt)
      .where(sql`${t.status} IN ('submitted', 'viewed', 'quoted')`),
    check(
      'service_requests_accepted_check',
      sql`${t.status} NOT IN ('accepted', 'in_progress', 'completed') OR ${t.acceptedQuoteId} IS NOT NULL`,
    ),
    check(
      'service_requests_address_check',
      sql`${t.contextType} = 'general' OR ${t.serviceAddress} IS NOT NULL`,
    ),
  ],
);

export const quotes = pgTable(
  'quotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceRequestId: uuid('service_request_id')
      .notNull()
      .references(() => serviceRequests.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    createdByUserId: text('created_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    quoteVersion: integer('quote_version').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull().default('BRL'),
    description: text('description').notNull(),
    conditionsText: text('conditions_text'),
    travelTermsText: text('travel_terms_text'),
    estimatedDurationMinutes: integer('estimated_duration_minutes'),
    proposedStartsAt: timestamptz('proposed_starts_at'),
    validUntil: timestamptz('valid_until').notNull(),
    status: quoteStatus('status').notNull().default('sent'),
    idempotencyKey: text('idempotency_key').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('quotes_version_key').on(t.serviceRequestId, t.businessId, t.quoteVersion),
    uniqueIndex('quotes_idempotency_key').on(t.serviceRequestId, t.idempotencyKey),
    // No máximo um aceite por pedido, mesmo sob concorrência (BR-QUOTE).
    uniqueIndex('quotes_accepted_key')
      .on(t.serviceRequestId)
      .where(sql`${t.status} = 'accepted'`),
    check('quotes_amount_check', sql`${t.amountMinor} >= 0`),
  ],
);

export const serviceRequestStatusHistory = pgTable('service_request_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  serviceRequestId: uuid('service_request_id')
    .notNull()
    .references(() => serviceRequests.id, { onDelete: 'restrict' }),
  fromStatus: serviceRequestStatus('from_status'),
  toStatus: serviceRequestStatus('to_status').notNull(),
  changedByUserId: text('changed_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
  reason: text('reason'),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

export const quoteStatusHistory = pgTable('quote_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  quoteId: uuid('quote_id')
    .notNull()
    .references(() => quotes.id, { onDelete: 'restrict' }),
  fromStatus: quoteStatus('from_status'),
  toStatus: quoteStatus('to_status').notNull(),
  changedByUserId: text('changed_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});
