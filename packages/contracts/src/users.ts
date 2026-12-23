import { z } from 'zod';

import {
  ianaTimezoneSchema,
  instantSchema,
  localTimeSchema,
  phoneE164Schema,
  uuidSchema,
} from './primitives.js';

export const userProfileSchema = z.object({
  /** Identificador do perfil: é o `contextId` do envio da foto. */
  id: uuidSchema,
  userId: z.string().min(1),
  displayName: z.string().min(1).max(80),
  phoneE164: phoneE164Schema.nullable(),
  locale: z.string().min(2).max(16),
  timezone: ianaTimezoneSchema,
  quietHoursStartLocal: localTimeSchema,
  quietHoursEndLocal: localTimeSchema,
  /** Foto opcional do próprio usuário, por URL assinada curta (ADR 0023). */
  photoUrl: z.url().nullable(),
});

export const updateUserProfileRequestSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
    phoneE164: phoneE164Schema.nullable(),
    timezone: ianaTimezoneSchema,
    quietHoursStartLocal: localTimeSchema,
    quietHoursEndLocal: localTimeSchema,
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    error: 'Informe ao menos um campo',
    path: [],
  })
  .refine(
    (value) =>
      value.quietHoursStartLocal === undefined ||
      value.quietHoursEndLocal === undefined ||
      value.quietHoursStartLocal !== value.quietHoursEndLocal,
    {
      error: 'Início e fim do horário silencioso devem ser diferentes',
      path: ['quietHoursEndLocal'],
    },
  );

/** Conta autenticada: identidade (Better Auth) + perfil de aplicação + capacidades derivadas. */
export const accountTypeSchema = z.enum(['customer', 'professional']);
export type AccountType = z.infer<typeof accountTypeSchema>;

export const meResponseSchema = z.object({
  accountType: accountTypeSchema,
  user: z.object({
    id: z.string().min(1),
    email: z.email(),
    emailVerified: z.boolean(),
    name: z.string(),
  }),
  profile: userProfileSchema,
  /** `customer` sempre; `admin`/`moderator`/`support_agent` vêm de `admin_role_assignments`. */
  capabilities: z.object({
    customer: z.literal(true),
    adminRoles: z.array(z.enum(['support_agent', 'moderator', 'admin'])),
  }),
});

export const consentTypeSchema = z.enum([
  'terms_of_service',
  'privacy_policy',
  'marketing_push',
  'marketing_email',
  'precise_location',
]);
export const consentEventSchema = z.enum(['granted', 'revoked']);
export const consentSourceSchema = z.enum(['web', 'mobile']);

export const recordConsentRequestSchema = z
  .object({
    consentType: consentTypeSchema,
    documentVersion: z.string().trim().min(1).max(64),
    event: consentEventSchema,
    source: consentSourceSchema,
  })
  .strict();

export const consentEventResponseSchema = z.object({
  id: z.uuid(),
  consentType: consentTypeSchema,
  documentVersion: z.string(),
  event: consentEventSchema,
  source: z.enum(['web', 'mobile', 'admin_import']),
  occurredAt: instantSchema,
});

/** Estado atual = evento mais recente por tipo; tipos nunca registrados não aparecem. */
export const consentStateResponseSchema = z.object({
  current: z.array(consentEventResponseSchema),
});

export type UserProfile = z.infer<typeof userProfileSchema>;
export type UpdateUserProfileRequest = z.infer<typeof updateUserProfileRequestSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;
export type ConsentType = z.infer<typeof consentTypeSchema>;
export type RecordConsentRequest = z.infer<typeof recordConsentRequestSchema>;
export type ConsentEventResponse = z.infer<typeof consentEventResponseSchema>;
export type ConsentStateResponse = z.infer<typeof consentStateResponseSchema>;

export const updateUserPhotoSchema = z.object({ mediaId: uuidSchema.nullable() }).strict();
export type UpdateUserPhoto = z.infer<typeof updateUserPhotoSchema>;
