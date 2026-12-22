/**
 * Mídia central da TASK-021 (DATABASE_SCHEMA §4.3, ADR 0008). Metadados e derivados ficam aqui; os binários ficam
 * no `ObjectStoragePort`. `business_id` referencia `businesses` (TASK-005);
 * os vínculos tipados (`business_media`, `service_media` etc.) nascem nas tasks donas de cada contexto.
 */
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  foreignKey,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { businesses, products, services } from './businesses.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const mediaPurpose = pgEnum('media_purpose', [
  'business_logo',
  'business_cover',
  'business_gallery',
  'service_photo',
  'product_photo',
  'request_attachment',
  'claim_evidence',
  'customer_photo',
]);
export const mediaKind = pgEnum('media_kind', ['image', 'audio', 'document']);
export const mediaVisibility = pgEnum('media_visibility', ['private', 'public_profile']);
export const mediaStatus = pgEnum('media_status', [
  'pending_upload',
  'processing',
  'ready',
  'rejected',
  'failed',
  'deleted',
]);
export const mediaStorageScope = pgEnum('media_storage_scope', ['private', 'public']);

export const mediaAssets = pgTable(
  'media_assets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerUserId: text('owner_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'restrict' }),
    purpose: mediaPurpose('purpose').notNull(),
    mediaKind: mediaKind('media_kind').notNull(),
    storageProvider: text('storage_provider').notNull(),
    storageKey: text('storage_key').notNull().unique(),
    mimeType: text('mime_type'),
    byteSize: bigint('byte_size', { mode: 'number' }),
    width: integer('width'),
    height: integer('height'),
    durationMs: integer('duration_ms'),
    checksumSha256: text('checksum_sha256'),
    visibility: mediaVisibility('visibility').notNull().default('private'),
    status: mediaStatus('status').notNull().default('pending_upload'),
    failureReason: text('failure_reason'),
    scanStatus: text('scan_status'),
    scanReason: text('scan_reason'),
    altText: text('alt_text'),
    placeholderHash: text('placeholder_hash'),
    moderationReason: text('moderation_reason'),
    reviewedByUserId: text('reviewed_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    reviewedAt: timestamptz('reviewed_at'),
    uploadExpiresAt: timestamptz('upload_expires_at').notNull(),
    uploadedAt: timestamptz('uploaded_at'),
    processedAt: timestamptz('processed_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
    deletedAt: timestamptz('deleted_at'),
    retentionUntil: timestamptz('retention_until'),
  },
  (t) => [
    // Alvo da FK composta dos vínculos: a mídia precisa ser do mesmo negócio.
    unique('media_assets_id_business_key').on(t.id, t.businessId),
    index('media_assets_owner_idx').on(t.ownerUserId, t.createdAt.desc()),
    index('media_assets_business_idx')
      .on(t.businessId, t.purpose)
      .where(sql`${t.businessId} IS NOT NULL AND ${t.deletedAt} IS NULL`),
    index('media_assets_pending_expiry_idx')
      .on(t.uploadExpiresAt)
      .where(sql`${t.status} = 'pending_upload'`),
    index('media_assets_retention_idx')
      .on(t.retentionUntil)
      .where(sql`${t.retentionUntil} IS NOT NULL AND ${t.status} <> 'deleted'`),
    // O master e o upload bruto vivem só em prefixos privados (ADR 0008).
    check('media_assets_storage_key_check', sql`${t.storageKey} ~ '^private/[a-z0-9/._-]+$'`),
    check('media_assets_storage_provider_check', sql`${t.storageProvider} IN ('local', 'spaces')`),
    check(
      'media_assets_kind_by_purpose_check',
      sql`(${t.purpose} IN ('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo') AND ${t.mediaKind} = 'image')
        OR (${t.purpose} = 'request_attachment' AND ${t.mediaKind} IN ('image', 'audio'))
        OR (${t.purpose} = 'claim_evidence' AND ${t.mediaKind} IN ('image', 'document'))
        OR (${t.purpose}::text = 'customer_photo' AND ${t.mediaKind} = 'image')`,
    ),
    check(
      'media_assets_business_required_check',
      sql`${t.purpose} NOT IN ('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo') OR ${t.businessId} IS NOT NULL`,
    ),
    // Só mídia de perfil de negócio pode ser publicável; anexo, evidência e catálogo de outro contexto não.
    check(
      'media_assets_public_profile_check',
      sql`${t.visibility} = 'private' OR ${t.purpose} IN ('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo')`,
    ),
    check(
      'media_assets_ready_metadata_check',
      sql`${t.status} <> 'ready' OR (${t.mimeType} IS NOT NULL AND ${t.byteSize} IS NOT NULL AND ${t.checksumSha256} IS NOT NULL AND ${t.processedAt} IS NOT NULL)`,
    ),
    check('media_assets_byte_size_check', sql`${t.byteSize} IS NULL OR ${t.byteSize} > 0`),
    check(
      'media_assets_dimensions_check',
      sql`(${t.width} IS NULL OR ${t.width} > 0) AND (${t.height} IS NULL OR ${t.height} > 0) AND (${t.durationMs} IS NULL OR ${t.durationMs} > 0)`,
    ),
    check(
      'media_assets_checksum_check',
      sql`${t.checksumSha256} IS NULL OR ${t.checksumSha256} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'media_assets_deleted_check',
      sql`(${t.status} = 'deleted') = (${t.deletedAt} IS NOT NULL)`,
    ),
  ],
);

export const mediaVariants = pgTable(
  'media_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'cascade' }),
    variantKey: text('variant_key').notNull(),
    format: text('format').notNull(),
    storageScope: mediaStorageScope('storage_scope').notNull().default('private'),
    storageKey: text('storage_key').notNull().unique(),
    mimeType: text('mime_type').notNull(),
    width: integer('width'),
    height: integer('height'),
    byteSize: bigint('byte_size', { mode: 'number' }).notNull(),
    checksumSha256: text('checksum_sha256').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('media_variants_media_key_scope_key').on(t.mediaId, t.variantKey, t.storageScope),
    check('media_variants_variant_key_check', sql`${t.variantKey} ~ '^[a-z]+_[0-9]+$'`),
    check(
      'media_variants_storage_key_check',
      sql`(${t.storageScope} = 'private' AND ${t.storageKey} ~ '^private/media/[a-z0-9/._-]+$')
        OR (${t.storageScope} = 'public' AND ${t.storageKey} ~ '^public/profiles/[a-z0-9/._-]+$')`,
    ),
    check('media_variants_byte_size_check', sql`${t.byteSize} > 0`),
    check(
      'media_variants_dimensions_check',
      sql`(${t.width} IS NULL OR ${t.width} > 0) AND (${t.height} IS NULL OR ${t.height} > 0)`,
    ),
    check('media_variants_checksum_check', sql`${t.checksumSha256} ~ '^[0-9a-f]{64}$'`),
  ],
);

export const businessMediaRole = pgEnum('business_media_role', ['logo', 'cover', 'gallery']);

/** Vínculo da mídia com o perfil (DATABASE_SCHEMA §4.3). Existe no máximo uma logo por negócio. */
export const businessMedia = pgTable(
  'business_media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    mediaId: uuid('media_id').notNull(),
    role: businessMediaRole('role').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'business_media_media_fk',
      columns: [t.mediaId, t.businessId],
      foreignColumns: [mediaAssets.id, mediaAssets.businessId],
    }).onDelete('restrict'),
    unique('business_media_business_media_key').on(t.businessId, t.mediaId),
    uniqueIndex('business_media_logo_key')
      .on(t.businessId)
      .where(sql`${t.role} = 'logo'`),
    uniqueIndex('business_media_cover_key')
      .on(t.businessId)
      .where(sql`${t.role} = 'cover'`),
  ],
);

/**
 * Fotos de serviço e produto (até 5 por item, FR-MEDIA-005). O vínculo composto com `media_assets` impede usar
 * mídia de outro negócio; `media_id` único impede reaproveitar a mesma imagem em dois itens.
 */
export const catalogMedia = pgTable(
  'catalog_media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'catalog_media_media_fk',
      columns: [t.mediaId, t.businessId],
      foreignColumns: [mediaAssets.id, mediaAssets.businessId],
    }).onDelete('restrict'),
    unique('catalog_media_media_key').on(t.mediaId),
    index('catalog_media_service_idx').on(t.serviceId),
    index('catalog_media_product_idx').on(t.productId),
    check(
      'catalog_media_target_check',
      sql`(${t.serviceId} IS NOT NULL) <> (${t.productId} IS NOT NULL)`,
    ),
  ],
);
