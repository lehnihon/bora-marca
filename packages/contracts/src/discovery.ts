import { z } from 'zod';

import { distanceBucketSchema, slugSchema } from './location.js';
import { cursorPageQuerySchema } from './pagination.js';
import { uuidSchema } from './primitives.js';
import { productHighlightSchema } from './product.js';
import { serviceHighlightSchema } from './service.js';

/** Tipos de FR-CATALOG-002: horário marcado, orçamento, pronta entrega e encomenda. */
export const offerKindSchema = z.enum([
  'scheduled_service',
  'quote_service',
  'product',
  'preorder',
]);
export type OfferKind = z.infer<typeof offerKindSchema>;

/** `informed`: há valor de referência; `on_request`: sob consulta. */
export const priceFilterSchema = z.enum(['informed', 'on_request']);
export type PriceFilter = z.infer<typeof priceFilterSchema>;

export const businessSearchQuerySchema = cursorPageQuerySchema.extend({
  /** Categoria de serviço; inclui as descendentes. */
  category: slugSchema.optional(),
  /** Bairro escolhido pelo cliente: pesa na distância (ADR 0016) e filtra a área atendida. */
  neighborhood: slugSchema.optional(),
  /** Texto livre: nome, itens publicados, categorias e descrição. */
  q: z.string().trim().min(2).max(80).optional(),
  offer: offerKindSchema.optional(),
  price: priceFilterSchema.optional(),
  /** Só o nome do negócio: atalho para marcar com um profissional (FR-CATALOG-013). */
  name: z.string().trim().min(2).max(80).optional(),
});
export type BusinessSearchQuery = z.infer<typeof businessSearchQuerySchema>;

export const categoryListQuerySchema = cursorPageQuerySchema.extend({
  kind: z.enum(['service', 'product']).default('service'),
});
export type CategoryListQuery = z.infer<typeof categoryListQuerySchema>;

/** Categoria ativa de serviço ou de produto; `parentSlug` monta a hierarquia no cliente. */
export const serviceCategorySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: slugSchema,
  parentSlug: slugSchema.nullable(),
});
export type ServiceCategory = z.infer<typeof serviceCategorySchema>;

export const businessSummarySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: slugSchema,
  description: z.string().nullable(),
  /** Logo ou foto do negócio por URL assinada curta; `null` sem imagem. */
  logoUrl: z.url().nullable(),
  /** Perfil de fonte pública ainda sem responsável: informativo e não verificado. */
  unclaimed: z.boolean(),
  hasWhatsapp: z.boolean(),
  /** Tem agenda ativa com serviço marcável: só então a tela oferece “Marcar”. */
  bookable: z.boolean(),
  /** Plano profissional vigente: destaque pago, com peso na busca. Não é verificação. */
  professional: z.boolean(),
  /** Vínculo do responsável comprovado por reivindicação aprovada; não se compra nem vem de pontos. */
  verified: z.boolean(),
  /** `null` sem bairro escolhido ou sem localização suficiente; nunca há coordenada. */
  distanceBucket: distanceBucketSchema.nullable(),
  /** Até três serviços publicados; vazio significa atendimento sob consulta. */
  services: z.array(serviceHighlightSchema),
  /** Até três produtos publicados e disponíveis. */
  products: z.array(productHighlightSchema),
});
export type BusinessSummary = z.infer<typeof businessSummarySchema>;

/** Favorito do usuário: só o necessário para o atalho e para saber quais ferramentas oferecer. */
export const favoriteBusinessSchema = z.object({
  businessId: uuidSchema,
  name: z.string(),
  slug: slugSchema,
  logoUrl: z.url().nullable(),
  bookable: z.boolean(),
  hasCatalog: z.boolean(),
  hasWhatsapp: z.boolean(),
});
export type FavoriteBusiness = z.infer<typeof favoriteBusinessSchema>;
export const favoriteListSchema = z.array(favoriteBusinessSchema);

export const dayAvailabilityQuerySchema = z.object({
  category: slugSchema,
  date: z.iso.date(),
});
export type DayAvailabilityQuery = z.infer<typeof dayAvailabilityQuerySchema>;

/** Um serviço de um negócio com horários livres no dia pedido (FR-BOOKING-018). */
export const dayAvailabilitySchema = z.object({
  businessId: uuidSchema,
  businessSlug: slugSchema,
  businessName: z.string(),
  logoUrl: z.url().nullable(),
  serviceId: uuidSchema,
  serviceName: z.string(),
  durationMinutes: z.int().nonnegative(),
  priceType: z.enum(['fixed', 'from', 'range', 'on_request']),
  priceMinMinor: z.int().nullable(),
  priceMaxMinor: z.int().nullable(),
  priceNote: z.string().nullable(),
  currency: z.string(),
  slots: z.array(z.object({ startsAt: z.iso.datetime(), localStart: z.string() })).min(1),
});
export type DayAvailability = z.infer<typeof dayAvailabilitySchema>;
export const dayAvailabilityListSchema = z.array(dayAvailabilitySchema);

/** `item` abre a conversa já perguntando o preço de um item publicado no catálogo. */
export const whatsappLinkQuerySchema = z.object({
  item: z.string().trim().min(1).max(120).optional(),
});
export type WhatsappLinkQuery = z.infer<typeof whatsappLinkQuerySchema>;
