import { z } from 'zod';

import { slugSchema } from './location.js';
import { phoneE164Schema, uuidSchema } from './primitives.js';

/** Papéis que administram o negócio; `staff` não entra (DATABASE_SCHEMA §4.2). */
export const businessManagerRoleSchema = z.enum(['owner', 'manager']);
export type BusinessManagerRole = z.infer<typeof businessManagerRoleSchema>;

export const businessModerationStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'suspended',
]);
export type BusinessModerationStatus = z.infer<typeof businessModerationStatusSchema>;

export const managedBusinessSummarySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: slugSchema,
  role: businessManagerRoleSchema,
});
export type ManagedBusinessSummary = z.infer<typeof managedBusinessSummarySchema>;

export const managedBusinessSchema = managedBusinessSummarySchema.extend({
  cityName: z.string(),
  description: z.string().nullable(),
  phoneE164: phoneE164Schema.nullable(),
  moderationStatus: businessModerationStatusSchema,
  /** Categorias de serviço para as quais o negócio recebe pedidos de orçamento. */
  quoteCategorySlugs: z.array(slugSchema),
  version: z.number().int(),
});
export type ManagedBusiness = z.infer<typeof managedBusinessSchema>;

/** Substitui a apresentação inteira; `version` evita sobrescrever a edição de outra pessoa. */
export const updateBusinessRequestSchema = z.object({
  version: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(600).nullable(),
  phoneE164: phoneE164Schema.nullable(),
  quoteCategorySlugs: z.array(slugSchema).min(1).max(10),
});
export type UpdateBusinessRequest = z.infer<typeof updateBusinessRequestSchema>;

export const businessLogoSchema = z.object({
  /** URL assinada curta; `null` sem logo. */
  url: z.url().nullable(),
});
export type BusinessLogo = z.infer<typeof businessLogoSchema>;

export const setBusinessLogoSchema = z.strictObject({ mediaId: uuidSchema });
export type SetBusinessLogo = z.infer<typeof setBusinessLogoSchema>;
