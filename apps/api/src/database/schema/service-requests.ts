/** Pedidos sob demanda, diretos ou abertos, e seus orçamentos (DATABASE_SCHEMA §4.6, TASK-009/017). */
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { directPaymentMethod, directPaymentStatus } from './appointments.js';
import { user } from './auth.generated.js';
import { businesses, categories, services } from './businesses.js';
import { cities, neighborhoods } from './geography.js';
import { mediaAssets } from './media.js';
import { disputeResolutionColumns } from './dispute-resolution.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const timestamps = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at').notNull().defaultNow(),
});

// O tipo anotado quebra a referência circular entre pedidos e propostas.
const acceptedQuoteTarget = (): [AnyPgColumn, AnyPgColumn] => [quotes.id, quotes.serviceRequestId];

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
export const requestMode = pgEnum('service_request_mode', ['direct', 'open_category']);
export const invitationStatus = pgEnum('service_request_invitation_status', [
  'invited',
  'viewed',
  'quoted',
  'declined',
  'expired',
  'cancelled',
  'scheduled',
]);
export const invitationWave = pgEnum('service_request_invitation_wave', ['priority', 'standard']);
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
    requestMode: requestMode('request_mode').notNull().default('direct'),
    /** No pedido aberto só é preenchido no aceite, com o negócio escolhido. */
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'restrict' }),
    /** Bairro, o único dado de lugar que os convidados veem. */
    publicAreaLabel: text('public_area_label'),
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
    /** Bairro usado para convidar; só pedidos abertos. */
    fanOutNeighborhoodId: uuid('fan_out_neighborhood_id').references(() => neighborhoods.id, {
      onDelete: 'restrict',
    }),
    fannedOutAt: timestamptz('fanned_out_at'),
    arrivedAt: timestamptz('arrived_at'),
    completedAt: timestamptz('completed_at'),
    expiresAt: timestamptz('expires_at').notNull(),
    statusReason: text('status_reason'),
    disputeReason: text('dispute_reason'),
    disputeOpenedByUserId: text('dispute_opened_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    disputeOpenedAt: timestamptz('dispute_opened_at'),
    ...disputeResolutionColumns(),
    businessNameSnapshot: text('business_name_snapshot'),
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
      'service_requests_mode_check',
      sql`${t.requestMode} = 'open_category' OR ${t.businessId} IS NOT NULL`,
    ),
    check(
      'service_requests_hired_business_check',
      sql`${t.status} NOT IN ('accepted', 'in_progress', 'completed') OR ${t.businessId} IS NOT NULL`,
    ),
    check(
      'service_requests_accepted_check',
      sql`${t.status} NOT IN ('accepted', 'in_progress', 'completed') OR ${t.acceptedQuoteId} IS NOT NULL`,
    ),
    check(
      'service_requests_address_check',
      sql`${t.contextType} = 'general' OR ${t.serviceAddress} IS NOT NULL`,
    ),
    // O aceite só pode apontar para uma proposta deste mesmo pedido (DATABASE_SCHEMA §4.6).
    foreignKey({
      name: 'service_requests_accepted_quote_fk',
      columns: [t.acceptedQuoteId, t.id],
      foreignColumns: acceptedQuoteTarget(),
    }).onDelete('restrict'),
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
    // Alvo da FK composta do aceite.
    unique('quotes_id_request_key').on(t.id, t.serviceRequestId),
    uniqueIndex('quotes_version_key').on(t.serviceRequestId, t.businessId, t.quoteVersion),
    uniqueIndex('quotes_idempotency_key').on(t.serviceRequestId, t.businessId, t.idempotencyKey),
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

export const serviceRequestInvitations = pgTable(
  'service_request_invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceRequestId: uuid('service_request_id')
      .notNull()
      .references(() => serviceRequests.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    status: invitationStatus('status').notNull().default('invited'),
    /** Materializada na criação do pedido; mudança de plano não reclassifica (TASK-018). */
    wave: invitationWave('wave').notNull().default('standard'),
    availableAt: timestamptz('available_at').notNull().defaultNow(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('service_request_invitations_key').on(t.serviceRequestId, t.businessId),
    index('service_request_invitations_business_idx').on(t.businessId, t.createdAt.desc()),
  ],
);

export const invitationStatusHistory = pgTable('service_request_invitation_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  invitationId: uuid('invitation_id')
    .notNull()
    .references(() => serviceRequestInvitations.id, { onDelete: 'restrict' }),
  fromStatus: invitationStatus('from_status'),
  toStatus: invitationStatus('to_status').notNull(),
  changedByUserId: text('changed_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

export const businessLeadPreferences = pgTable(
  'business_lead_preferences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    isEnabled: boolean('is_enabled').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('business_lead_preferences_key').on(t.businessId, t.categoryId)],
);

/** Fotos privadas do pedido (DATABASE_SCHEMA §4.6): até 3, visíveis só ao cliente e ao negócio que atende. */
export const serviceRequestAttachments = pgTable(
  'service_request_attachments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceRequestId: uuid('service_request_id')
      .notNull()
      .references(() => serviceRequests.id, { onDelete: 'restrict' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'restrict' }),
    uploadedByUserId: text('uploaded_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('service_request_attachments_key').on(t.serviceRequestId, t.mediaId)],
);
