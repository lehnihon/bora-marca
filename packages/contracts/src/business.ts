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

/** Ferramentas que o responsável deixa disponíveis ao cliente (FR-CATALOG-015). */
export const businessToolsSchema = z.object({
  booking: z.boolean(),
  catalog: z.boolean(),
  whatsapp: z.boolean(),
});
export type BusinessTools = z.infer<typeof businessToolsSchema>;

export const managedBusinessSchema = managedBusinessSummarySchema.extend({
  cityName: z.string(),
  description: z.string().nullable(),
  phoneE164: phoneE164Schema.nullable(),
  moderationStatus: businessModerationStatusSchema,
  /** Categorias de serviço para as quais o negócio recebe pedidos de orçamento. */
  quoteCategorySlugs: z.array(slugSchema),
  tools: businessToolsSchema,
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

export const businessGalleryRoleSchema = z.enum(['cover', 'gallery']);
export type BusinessGalleryRole = z.infer<typeof businessGalleryRoleSchema>;

export const businessGalleryItemSchema = z.object({
  mediaId: uuidSchema,
  role: businessGalleryRoleSchema,
  /** URL assinada curta do derivado de cartão. */
  url: z.url(),
  altText: z.string().nullable(),
});
export type BusinessGalleryItem = z.infer<typeof businessGalleryItemSchema>;

export const businessGallerySchema = z.object({
  items: z.array(businessGalleryItemSchema),
  /** Mídias de apresentação em uso (logo, capa e galeria) e o limite do plano vigente. */
  used: z.int().min(0),
  limit: z.int().positive(),
});
export type BusinessGallery = z.infer<typeof businessGallerySchema>;

export const addBusinessGalleryItemSchema = z.strictObject({
  mediaId: uuidSchema,
  role: businessGalleryRoleSchema,
  /** Texto alternativo informado por quem enviou; sem ele, o cliente descreve pelo nome. */
  altText: z.string().trim().max(150, 'Use até 150 caracteres.').optional(),
});
export type AddBusinessGalleryItem = z.infer<typeof addBusinessGalleryItemSchema>;

export const setBusinessLogoSchema = z.strictObject({ mediaId: uuidSchema });
export type SetBusinessLogo = z.infer<typeof setBusinessLogoSchema>;

/** Cadastro do zero por uma conta de profissional; nasce aguardando aprovação (FR-CLAIM). */
export const createBusinessRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  quoteCategorySlugs: z.array(slugSchema).min(1).max(10),
  citySlug: slugSchema,
  neighborhoodSlug: slugSchema,
  phoneE164: phoneE164Schema,
});
export type CreateBusinessRequest = z.infer<typeof createBusinessRequestSchema>;

export const businessSuggestionQuerySchema = z.object({
  name: z.string().trim().min(3).max(120),
  citySlug: slugSchema,
});
export type BusinessSuggestionQuery = z.infer<typeof businessSuggestionQuerySchema>;

/** Perfis pré-cadastrados parecidos, para reivindicar em vez de duplicar. */
export const businessSuggestionsSchema = z.object({
  items: z.array(z.object({ slug: slugSchema, name: z.string() })),
});
export type BusinessSuggestions = z.infer<typeof businessSuggestionsSchema>;

export const adminBusinessSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  cityName: z.string(),
  neighborhoodName: z.string().nullable(),
  phoneE164: z.string().nullable(),
  ownerName: z.string(),
  ownerEmail: z.string(),
  categoryNames: z.array(z.string()),
  moderationStatus: businessModerationStatusSchema,
  createdAt: z.iso.datetime(),
});
export type AdminBusiness = z.infer<typeof adminBusinessSchema>;
