export { healthResponseSchema, healthStatusSchema } from './health.js';
export type { HealthResponse, HealthStatus } from './health.js';

export {
  instantSchema,
  ianaTimezoneSchema,
  localTimeSchema,
  phoneE164Schema,
  uuidSchema,
} from './primitives.js';

export { apiErrorCodeSchema, apiErrorSchema, fieldErrorSchema, toFieldErrors } from './errors.js';
export type { ApiError, ApiErrorCode, FieldError } from './errors.js';

export { PAGE_LIMIT_DEFAULT, PAGE_LIMIT_MAX, cursorPageQuerySchema } from './pagination.js';
export type { CursorPageQuery } from './pagination.js';

export {
  dataEnvelopeSchema,
  pageEnvelopeSchema,
  pageMetaSchema,
  responseMetaSchema,
} from './envelope.js';
export type { DataEnvelope, PageEnvelope, PageMeta, ResponseMeta } from './envelope.js';

export { IDEMPOTENCY_KEY_HEADER, idempotencyKeySchema } from './idempotency.js';

export {
  consentEventResponseSchema,
  consentEventSchema,
  consentSourceSchema,
  consentStateResponseSchema,
  consentTypeSchema,
  meResponseSchema,
  recordConsentRequestSchema,
  updateUserProfileRequestSchema,
  userProfileSchema,
} from './users.js';
export type {
  ConsentEventResponse,
  ConsentStateResponse,
  ConsentType,
  MeResponse,
  RecordConsentRequest,
  UpdateUserProfileRequest,
  UserProfile,
} from './users.js';

export {
  adminRoleAssignmentSchema,
  adminRoleSchema,
  grantAdminRoleRequestSchema,
  revokeAdminRoleRequestSchema,
} from './admin.js';
export type {
  AdminRole,
  AdminRoleAssignment,
  GrantAdminRoleRequest,
  RevokeAdminRoleRequest,
} from './admin.js';

export {
  MEDIA_PURPOSE_LIMITS,
  createMediaUploadRequestSchema,
  mediaAssetSchema,
  mediaKindSchema,
  mediaPurposeSchema,
  mediaStatusSchema,
  mediaUploadContentTypeSchema,
  mediaUploadIntentSchema,
  mediaVariantSchema,
} from './media.js';
export type {
  CreateMediaUploadRequest,
  MediaAsset,
  MediaKind,
  MediaPurpose,
  MediaPurposeLimits,
  MediaStatus,
  MediaUploadContentType,
  MediaUploadIntent,
  MediaVariant,
} from './media.js';
