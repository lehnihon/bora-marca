/**
 * Negócios e descoberta (DATABASE_SCHEMA §4.2, TASK-005). Catálogo de itens, proveniência e claims vêm depois.
 * Os vínculos de categoria com o `kind` correto são garantidos por trigger (migration própria).
 */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  type AnyPgColumn,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { cities, locationPrecision } from './geography.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const latitude = (name: string) => numeric(name, { precision: 8, scale: 6, mode: 'number' });
const longitude = (name: string) => numeric(name, { precision: 9, scale: 6, mode: 'number' });
const timestamps = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at').notNull().defaultNow(),
});

export const categoryKind = pgEnum('category_kind', ['business', 'service', 'product']);
export const claimState = pgEnum('business_claim_state', ['unclaimed', 'pending', 'claimed']);
export const moderationStatus = pgEnum('business_moderation_status', [
  'pending',
  'approved',
  'rejected',
  'suspended',
]);
export const memberRole = pgEnum('business_member_role', ['owner', 'manager', 'staff']);
export const membershipStatus = pgEnum('business_membership_status', [
  'invited',
  'active',
  'suspended',
]);
export const businessCapability = pgEnum('business_capability', [
  'scheduled_services',
  'on_demand_services',
  'products',
]);
export const coordinatesSource = pgEnum('coordinates_source', [
  'device_gps',
  'manual_pin',
  'geocoded_address',
  'neighborhood_centroid',
  'city_centroid',
]);
export const locationVisibility = pgEnum('location_visibility', ['exact', 'neighborhood_only']);
export const serviceAreaKind = pgEnum('service_area_kind', ['radius', 'municipality']);

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, {
      onDelete: 'restrict',
    }),
    kind: categoryKind('kind').notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('categories_kind_slug_key')
      .on(t.kind, t.slug)
      .where(sql`${t.deletedAt} IS NULL`),
    check('categories_slug_check', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
  ],
);

export const businesses = pgTable(
  'businesses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    legalName: text('legal_name'),
    description: text('description'),
    phoneE164: text('phone_e164'),
    email: text('email'),
    websiteUrl: text('website_url'),
    defaultTimezone: text('default_timezone').notNull().default('America/Sao_Paulo'),
    claimState: claimState('claim_state').notNull().default('unclaimed'),
    moderationStatus: moderationStatus('moderation_status').notNull().default('pending'),
    publicSourceOptOutAt: timestamptz('public_source_opt_out_at'),
    bookingEnabled: boolean('booking_enabled').notNull().default(true),
    catalogVisible: boolean('catalog_visible').notNull().default(true),
    whatsappEnabled: boolean('whatsapp_enabled').notNull().default(true),
    version: integer('version').notNull().default(1),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('businesses_slug_key')
      .on(t.slug)
      .where(sql`${t.deletedAt} IS NULL`),
    index('businesses_city_moderation_idx').on(t.cityId, t.moderationStatus, t.id),
    check('businesses_slug_check', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check('businesses_name_check', sql`length(btrim(${t.name})) > 0`),
    check(
      'businesses_phone_e164_check',
      sql`${t.phoneE164} IS NULL OR ${t.phoneE164} ~ '^\\+[1-9][0-9]{7,14}$'`,
    ),
  ],
);

export const businessLocations = pgTable(
  'business_locations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    addressLine1: text('address_line1'),
    addressLine2: text('address_line2'),
    district: text('district'),
    city: text('city'),
    stateCode: text('state_code'),
    postalCode: text('postal_code'),
    countryCode: text('country_code').notNull().default('BR'),
    latitude: latitude('latitude'),
    longitude: longitude('longitude'),
    locationPrecision: locationPrecision('location_precision').notNull().default('city'),
    coordinatesSource: coordinatesSource('coordinates_source'),
    accuracyM: integer('accuracy_m'),
    geocodedAt: timestamptz('geocoded_at'),
    geocodingProvider: text('geocoding_provider'),
    locationVisibility: locationVisibility('location_visibility')
      .notNull()
      .default('neighborhood_only'),
    timezone: text('timezone').notNull().default('America/Sao_Paulo'),
    isPrimary: boolean('is_primary').notNull().default(false),
    pickupEnabled: boolean('pickup_enabled').notNull().default(false),
    deliveryEnabled: boolean('delivery_enabled').notNull().default(false),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    // Alvo da FK composta das áreas: a unidade precisa ser do mesmo negócio.
    unique('business_locations_id_business_key').on(t.id, t.businessId),
    uniqueIndex('business_locations_primary_key')
      .on(t.businessId)
      .where(sql`${t.isPrimary} AND ${t.deletedAt} IS NULL`),
    index('business_locations_coordinates_idx').on(t.latitude, t.longitude),
    check(
      'business_locations_coordinates_check',
      sql`(${t.latitude} IS NULL AND ${t.longitude} IS NULL AND ${t.coordinatesSource} IS NULL) OR (${t.latitude} IS NOT NULL AND ${t.longitude} IS NOT NULL AND ${t.coordinatesSource} IS NOT NULL AND ${t.latitude} BETWEEN -90 AND 90 AND ${t.longitude} BETWEEN -180 AND 180)`,
    ),
    check('business_locations_accuracy_check', sql`${t.accuracyM} IS NULL OR ${t.accuracyM} >= 0`),
  ],
);

export const businessMembers = pgTable(
  'business_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    role: memberRole('role').notNull(),
    status: membershipStatus('status').notNull().default('invited'),
    invitedByUserId: text('invited_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    joinedAt: timestamptz('joined_at'),
    /** `owner`/`manager` que também querem os lembretes da equipe (FR-NOTIFICATION-010). */
    operationalAlerts: boolean('operational_alerts').notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('business_members_business_user_key').on(t.businessId, t.userId),
    index('business_members_user_idx').on(t.userId),
  ],
);

export const businessCapabilities = pgTable(
  'business_capabilities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    capability: businessCapability('capability').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('business_capabilities_key').on(t.businessId, t.capability)],
);

export const businessCategories = pgTable(
  'business_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('business_categories_key').on(t.businessId, t.categoryId),
    index('business_categories_category_idx').on(t.categoryId, t.businessId),
  ],
);

export const businessQuoteCategories = pgTable(
  'business_quote_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('business_quote_categories_key').on(t.businessId, t.categoryId),
    index('business_quote_categories_category_idx').on(t.categoryId, t.businessId),
  ],
);

export const businessServiceAreas = pgTable(
  'business_service_areas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    locationId: uuid('location_id'),
    areaKind: serviceAreaKind('area_kind').notNull(),
    centerLatitude: latitude('center_latitude'),
    centerLongitude: longitude('center_longitude'),
    radiusM: integer('radius_m'),
    cityId: uuid('city_id').references(() => cities.id, { onDelete: 'restrict' }),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      name: 'business_service_areas_location_fk',
      columns: [t.locationId, t.businessId],
      foreignColumns: [businessLocations.id, businessLocations.businessId],
    }).onDelete('restrict'),
    index('business_service_areas_business_idx').on(t.businessId),
    index('business_service_areas_city_idx').on(t.cityId, t.businessId),
    index('business_service_areas_center_idx').on(t.centerLatitude, t.centerLongitude),
    check(
      'service_area_shape_check',
      sql`(${t.areaKind} = 'radius' AND ${t.centerLatitude} IS NOT NULL AND ${t.centerLongitude} IS NOT NULL AND ${t.radiusM} > 0 AND ${t.cityId} IS NULL) OR (${t.areaKind} = 'municipality' AND ${t.cityId} IS NOT NULL AND ${t.centerLatitude} IS NULL AND ${t.centerLongitude} IS NULL AND ${t.radiusM} IS NULL)`,
    ),
    check(
      'service_area_center_check',
      sql`${t.centerLatitude} IS NULL OR (${t.centerLatitude} BETWEEN -90 AND 90 AND ${t.centerLongitude} BETWEEN -180 AND 180)`,
    ),
  ],
);

export const serviceBookingMode = pgEnum('service_booking_mode', ['scheduled', 'on_demand']);
export const serviceFulfillmentMode = pgEnum('service_fulfillment_mode', [
  'at_business',
  'at_customer',
  'online',
]);

export const priceType = pgEnum('price_type', ['fixed', 'from', 'range', 'on_request']);
export const catalogStatus = pgEnum('catalog_status', ['draft', 'published', 'archived']);

export const productKind = pgEnum('product_kind', ['product', 'preorder']);
export const productFulfillmentMode = pgEnum('product_fulfillment_mode', [
  'pickup',
  'delivery',
  'both',
]);

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    productKind: productKind('product_kind').notNull(),
    fulfillmentMode: productFulfillmentMode('fulfillment_mode').notNull(),
    priceType: priceType('price_type').notNull(),
    priceMinMinor: integer('price_min_minor'),
    priceMaxMinor: integer('price_max_minor'),
    currency: text('currency').notNull().default('BRL'),
    priceNote: text('price_note'),
    isAvailable: boolean('is_available').notNull().default(true),
    preparationMinutes: integer('preparation_minutes').notNull().default(0),
    minimumLeadTimeMinutes: integer('minimum_lead_time_minutes').notNull().default(0),
    orderCutoffLocalTime: time('order_cutoff_local_time'),
    dailyCapacity: integer('daily_capacity'),
    status: catalogStatus('status').notNull().default('draft'),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('products_business_slug_key')
      .on(t.businessId, t.slug)
      .where(sql`${t.deletedAt} IS NULL`),
    index('products_category_idx').on(t.categoryId),
    check('products_name_check', sql`length(btrim(${t.name})) > 0`),
    check('products_currency_check', sql`${t.currency} = 'BRL'`),
    check(
      'products_price_shape_check',
      sql`(${t.priceType} IN ('fixed', 'from') AND ${t.priceMinMinor} IS NOT NULL AND ${t.priceMinMinor} > 0 AND ${t.priceMaxMinor} IS NULL) OR (${t.priceType} = 'range' AND ${t.priceMinMinor} IS NOT NULL AND ${t.priceMaxMinor} IS NOT NULL AND ${t.priceMinMinor} > 0 AND ${t.priceMaxMinor} >= ${t.priceMinMinor}) OR (${t.priceType} = 'on_request' AND ${t.priceMinMinor} IS NULL AND ${t.priceMaxMinor} IS NULL)`,
    ),
    check(
      'products_lead_time_check',
      sql`${t.preparationMinutes} >= 0 AND ${t.minimumLeadTimeMinutes} >= 0 AND (${t.productKind} <> 'preorder' OR ${t.minimumLeadTimeMinutes} > 0)`,
    ),
    check('products_capacity_check', sql`${t.dailyCapacity} IS NULL OR ${t.dailyCapacity} > 0`),
  ],
);

/** Variação simples do produto. Substituir os grupos encerra os antigos (`deleted_at`). */
export const productOptionGroups = pgTable(
  'product_option_groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    minSelections: integer('min_selections').notNull(),
    maxSelections: integer('max_selections').notNull(),
    isRequired: boolean('is_required').notNull(),
    sortOrder: integer('sort_order').notNull(),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    index('product_option_groups_product_idx')
      .on(t.productId)
      .where(sql`${t.deletedAt} IS NULL`),
    check(
      'product_option_groups_selection_check',
      sql`${t.minSelections} >= 0 AND ${t.maxSelections} >= 1 AND ${t.minSelections} <= ${t.maxSelections}`,
    ),
  ],
);

export const productOptions = pgTable(
  'product_options',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => productOptionGroups.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    additionalPriceMinor: integer('additional_price_minor').notNull().default(0),
    isAvailable: boolean('is_available').notNull().default(true),
    sortOrder: integer('sort_order').notNull(),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    index('product_options_group_idx').on(t.groupId),
    check('product_options_price_check', sql`${t.additionalPriceMinor} >= 0`),
  ],
);

export const services = pgTable(
  'services',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    bookingMode: serviceBookingMode('booking_mode').notNull(),
    fulfillmentMode: serviceFulfillmentMode('fulfillment_mode').notNull(),
    priceType: priceType('price_type').notNull(),
    priceMinMinor: integer('price_min_minor'),
    priceMaxMinor: integer('price_max_minor'),
    currency: text('currency').notNull().default('BRL'),
    priceNote: text('price_note'),
    durationMinutes: integer('duration_minutes'),
    bufferMinutes: integer('buffer_minutes').notNull().default(0),
    cancellationPolicyText: text('cancellation_policy_text'),
    status: catalogStatus('status').notNull().default('draft'),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('services_business_slug_key')
      .on(t.businessId, t.slug)
      .where(sql`${t.deletedAt} IS NULL`),
    index('services_category_idx').on(t.categoryId),
    check('services_name_check', sql`length(btrim(${t.name})) > 0`),
    check('services_currency_check', sql`${t.currency} = 'BRL'`),
    // Preço ausente fica nulo, nunca zero (BR-PRICE-001).
    check(
      'services_price_shape_check',
      sql`(${t.priceType} IN ('fixed', 'from') AND ${t.priceMinMinor} IS NOT NULL AND ${t.priceMinMinor} > 0 AND ${t.priceMaxMinor} IS NULL) OR (${t.priceType} = 'range' AND ${t.priceMinMinor} IS NOT NULL AND ${t.priceMaxMinor} IS NOT NULL AND ${t.priceMinMinor} > 0 AND ${t.priceMaxMinor} >= ${t.priceMinMinor}) OR (${t.priceType} = 'on_request' AND ${t.priceMinMinor} IS NULL AND ${t.priceMaxMinor} IS NULL)`,
    ),
    check(
      'services_duration_check',
      sql`(${t.durationMinutes} IS NULL OR ${t.durationMinutes} > 0) AND (${t.bookingMode} <> 'scheduled' OR ${t.durationMinutes} IS NOT NULL)`,
    ),
    check('services_buffer_check', sql`${t.bufferMinutes} >= 0`),
  ],
);

export const availabilityExceptionKind = pgEnum('availability_exception_kind', [
  'closed',
  'custom_open',
]);

export const staffMembers = pgTable(
  'staff_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    userId: text('user_id').references(() => user.id, { onDelete: 'restrict' }),
    displayName: text('display_name').notNull(),
    bio: text('bio'),
    isActive: boolean('is_active').notNull().default(true),
    deletedAt: timestamptz('deleted_at'),
    ...timestamps(),
  },
  (t) => [
    unique('staff_members_id_business_key').on(t.id, t.businessId),
    uniqueIndex('staff_members_user_key')
      .on(t.businessId, t.userId)
      .where(sql`${t.userId} IS NOT NULL AND ${t.deletedAt} IS NULL`),
    index('staff_members_business_idx').on(t.businessId),
    check('staff_members_name_check', sql`length(btrim(${t.displayName})) > 0`),
  ],
);

/** O mesmo negócio nos dois lados é garantido por trigger. */
export const serviceStaff = pgTable(
  'service_staff',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }),
    staffMemberId: uuid('staff_member_id')
      .notNull()
      .references(() => staffMembers.id, { onDelete: 'restrict' }),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('service_staff_key').on(t.serviceId, t.staffMemberId),
    index('service_staff_member_idx').on(t.staffMemberId),
  ],
);

export const availabilityRules = pgTable(
  'availability_rules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    staffMemberId: uuid('staff_member_id'),
    locationId: uuid('location_id'),
    /** 0 = domingo. */
    weekday: smallint('weekday').notNull(),
    startLocalTime: time('start_local_time').notNull(),
    endLocalTime: time('end_local_time').notNull(),
    validFrom: date('valid_from'),
    validUntil: date('valid_until'),
    timezone: text('timezone').notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      name: 'availability_rules_staff_fk',
      columns: [t.staffMemberId, t.businessId],
      foreignColumns: [staffMembers.id, staffMembers.businessId],
    }).onDelete('restrict'),
    foreignKey({
      name: 'availability_rules_location_fk',
      columns: [t.locationId, t.businessId],
      foreignColumns: [businessLocations.id, businessLocations.businessId],
    }).onDelete('restrict'),
    index('availability_rules_lookup_idx').on(t.businessId, t.staffMemberId, t.weekday),
    check('availability_rules_weekday_check', sql`${t.weekday} BETWEEN 0 AND 6`),
    check('availability_rules_time_check', sql`${t.startLocalTime} < ${t.endLocalTime}`),
    check(
      'availability_rules_validity_check',
      sql`${t.validFrom} IS NULL OR ${t.validUntil} IS NULL OR ${t.validFrom} <= ${t.validUntil}`,
    ),
  ],
);

export const availabilityExceptions = pgTable(
  'availability_exceptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    staffMemberId: uuid('staff_member_id'),
    locationId: uuid('location_id'),
    kind: availabilityExceptionKind('kind').notNull(),
    startsAt: timestamptz('starts_at').notNull(),
    endsAt: timestamptz('ends_at').notNull(),
    reason: text('reason'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'availability_exceptions_staff_fk',
      columns: [t.staffMemberId, t.businessId],
      foreignColumns: [staffMembers.id, staffMembers.businessId],
    }).onDelete('restrict'),
    foreignKey({
      name: 'availability_exceptions_location_fk',
      columns: [t.locationId, t.businessId],
      foreignColumns: [businessLocations.id, businessLocations.businessId],
    }).onDelete('restrict'),
    index('availability_exceptions_range_idx').on(
      t.businessId,
      t.staffMemberId,
      t.startsAt,
      t.endsAt,
    ),
    check('availability_exceptions_range_check', sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

export const businessSourceKind = pgEnum('business_source_kind', [
  'manual',
  'owner_submission',
  'public_source',
]);

/** Proveniência de cada perfil (FR-CLAIM-001): finalidade e base legal são obrigatórias. */
export const businessSources = pgTable(
  'business_sources',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    sourceKind: businessSourceKind('source_kind').notNull(),
    sourceName: text('source_name'),
    sourceUrl: text('source_url'),
    externalRecordKey: text('external_record_key'),
    collectedAt: timestamptz('collected_at').notNull(),
    lastVerifiedAt: timestamptz('last_verified_at'),
    purpose: text('purpose').notNull(),
    lawfulBasis: text('lawful_basis').notNull(),
    attributionText: text('attribution_text'),
    ...timestamps(),
  },
  (t) => [
    index('business_sources_business_idx').on(t.businessId),
    uniqueIndex('business_sources_external_key')
      .on(t.sourceName, t.externalRecordKey)
      .where(sql`${t.externalRecordKey} IS NOT NULL`),
    check(
      'business_sources_public_name_check',
      sql`${t.sourceKind} <> 'public_source' OR ${t.sourceName} IS NOT NULL`,
    ),
  ],
);
