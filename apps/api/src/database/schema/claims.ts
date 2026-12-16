/** Reivindicação, correção e oposição (DATABASE_SCHEMA §4.2 e §4.13, TASK-006). */
import { sql } from 'drizzle-orm';
import {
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
import { businesses } from './businesses.js';
import { mediaAssets } from './media.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const timestamps = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at').notNull().defaultNow(),
});

export const claimStatus = pgEnum('claim_status', [
  'started',
  'pending_contact_verification',
  'pending_manual_review',
  'approved',
  'rejected',
  'expired',
  'cancelled',
]);
export const claimVerificationMethod = pgEnum('claim_verification_method', [
  'otp',
  'manual_evidence',
]);
export const verificationChannel = pgEnum('verification_channel', ['whatsapp', 'corporate_email']);
export const claimVerificationStatus = pgEnum('claim_verification_status', [
  'pending',
  'verified',
  'expired',
  'failed',
  'cancelled',
]);
export const privacyRequestType = pgEnum('privacy_request_type', [
  'access',
  'export',
  'correction',
  'erasure',
  'public_source_opt_out',
]);
export const privacyRequestStatus = pgEnum('privacy_request_status', [
  'received',
  'in_review',
  'awaiting_requester',
  'completed',
  'rejected',
  'cancelled',
]);

export const businessClaims = pgTable(
  'business_claims',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    claimantUserId: text('claimant_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    status: claimStatus('status').notNull().default('started'),
    submittedAt: timestamptz('submitted_at'),
    decidedAt: timestamptz('decided_at'),
    reviewerUserId: text('reviewer_user_id').references(() => user.id, { onDelete: 'restrict' }),
    decisionReason: text('decision_reason'),
    appealReason: text('appeal_reason'),
    appealedAt: timestamptz('appealed_at'),
    appealDecidedAt: timestamptz('appeal_decided_at'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('business_claims_active_key')
      .on(t.businessId)
      .where(
        sql`${t.status} IN ('started', 'pending_contact_verification', 'pending_manual_review')`,
      ),
    index('business_claims_claimant_idx').on(t.claimantUserId, t.createdAt),
    index('business_claims_status_idx').on(t.status, t.createdAt),
  ],
);

export const claimVerifications = pgTable(
  'claim_verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    claimId: uuid('claim_id')
      .notNull()
      .references(() => businessClaims.id, { onDelete: 'restrict' }),
    method: claimVerificationMethod('method').notNull(),
    channel: verificationChannel('channel'),
    destinationMasked: text('destination_masked'),
    /** Para o limite por destino sem guardar o contato. */
    destinationHash: text('destination_hash'),
    requesterIpHash: text('requester_ip_hash'),
    requesterDeviceHash: text('requester_device_hash'),
    otpHash: text('otp_hash'),
    status: claimVerificationStatus('status').notNull().default('pending'),
    expiresAt: timestamptz('expires_at'),
    attemptCount: integer('attempt_count').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(5),
    lastAttemptAt: timestamptz('last_attempt_at'),
    verifiedAt: timestamptz('verified_at'),
    manualDocumentNumberCiphertext: text('manual_document_number_ciphertext'),
    manualDocumentNumberHash: text('manual_document_number_hash'),
    manualEvidenceMediaId: uuid('manual_evidence_media_id').references(() => mediaAssets.id, {
      onDelete: 'restrict',
    }),
    manualEvidenceNote: text('manual_evidence_note'),
    reviewerUserId: text('reviewer_user_id').references(() => user.id, { onDelete: 'restrict' }),
    reviewedAt: timestamptz('reviewed_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('claim_verifications_pending_key')
      .on(t.claimId)
      .where(sql`${t.status} = 'pending'`),
    index('claim_verifications_destination_idx').on(t.destinationHash, t.createdAt),
    index('claim_verifications_ip_idx').on(t.requesterIpHash, t.createdAt),
    check(
      'claim_verification_attempts_check',
      sql`${t.attemptCount} >= 0 AND ${t.attemptCount} <= ${t.maxAttempts}`,
    ),
    check(
      'claim_verification_shape_check',
      sql`(${t.method} = 'otp' AND ${t.channel} IS NOT NULL AND ${t.destinationMasked} IS NOT NULL AND ${t.otpHash} IS NOT NULL AND ${t.expiresAt} IS NOT NULL AND ${t.manualDocumentNumberHash} IS NULL AND ${t.manualEvidenceMediaId} IS NULL) OR (${t.method} = 'manual_evidence' AND ${t.channel} IS NULL AND ${t.otpHash} IS NULL AND ${t.manualDocumentNumberCiphertext} IS NOT NULL AND ${t.manualDocumentNumberHash} IS NOT NULL AND ${t.manualEvidenceMediaId} IS NOT NULL)`,
    ),
  ],
);

export const privacyRequests = pgTable(
  'privacy_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => user.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'restrict' }),
    requestType: privacyRequestType('request_type').notNull(),
    requesterContactCiphertext: text('requester_contact_ciphertext'),
    requesterContactHash: text('requester_contact_hash'),
    requesterIpHash: text('requester_ip_hash'),
    status: privacyRequestStatus('status').notNull().default('received'),
    details: text('details').notNull(),
    requestedAt: timestamptz('requested_at').notNull().defaultNow(),
    dueAt: timestamptz('due_at').notNull(),
    completedAt: timestamptz('completed_at'),
    processedByUserId: text('processed_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    resolutionNotes: text('resolution_notes'),
    ...timestamps(),
  },
  (t) => [
    index('privacy_requests_status_idx').on(t.status, t.dueAt),
    index('privacy_requests_ip_idx').on(t.requesterIpHash, t.requestedAt),
    check(
      'privacy_requests_requester_check',
      sql`${t.userId} IS NOT NULL OR ${t.requesterContactHash} IS NOT NULL`,
    ),
  ],
);

/** Só derivados mínimos: impede reimportar sem guardar o perfil removido. */
export const publicDataSuppressions = pgTable(
  'public_data_suppressions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sourceName: text('source_name').notNull(),
    externalRecordKeyHash: text('external_record_key_hash').notNull(),
    contactHash: text('contact_hash'),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'restrict' }),
    reason: text('reason').notNull(),
    requestedAt: timestamptz('requested_at').notNull(),
    retentionUntil: timestamptz('retention_until'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('public_data_suppressions_key').on(t.sourceName, t.externalRecordKeyHash)],
);
