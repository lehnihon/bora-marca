import { dateRangeShape, refineDateRange } from './booking.js';
import { z } from 'zod';

import { itemHighlightSchema } from './item.js';
import { distanceBucketSchema, slugSchema } from './location.js';
import { cursorPageQuerySchema } from './pagination.js';
import { uuidSchema, medalSchema } from './primitives.js';

/** Filtro por como o cliente contrata (FR-CATALOG-002). */
export const offerKindSchema = z.enum(['book', 'quote', 'order']);
export type OfferKind = z.infer<typeof offerKindSchema>;

/** `informed`: há valor de referência; `on_request`: sob consulta. */
export const priceFilterSchema = z.enum(['informed', 'on_request']);
export type PriceFilter = z.infer<typeof priceFilterSchema>;

export const businessSearchQuerySchema = cursorPageQuerySchema.extend({
  /** Categoria de serviço; inclui as descendentes. */
  category: slugSchema.optional(),
  /** Bairro escolhido pelo cliente: pesa na distância (ADR 0016) e filtra a área atendida. */
  neighborhood: slugSchema.optional(),
  /** Bairro de onde o cliente está: só mede a distância, sem filtrar quem aparece. */
  from: slugSchema.optional(),
  /** Texto livre: nome, itens publicados, categorias e descrição. */
  q: z.string().trim().min(2).max(80).optional(),
  offer: offerKindSchema.optional(),
  price: priceFilterSchema.optional(),
  /** Só o nome do negócio: atalho para marcar com um profissional (FR-CATALOG-013). */
  name: z.string().trim().min(2).max(80).optional(),
});
export type BusinessSearchQuery = z.infer<typeof businessSearchQuerySchema>;

/** Origem da distância aproximada (bairro mais próximo do aparelho); desconhecida é ignorada. */
export const viewerOriginQuerySchema = z.object({ from: slugSchema.optional() });
export type ViewerOriginQuery = z.infer<typeof viewerOriginQuerySchema>;

export const categoryListQuerySchema = cursorPageQuerySchema;
export type CategoryListQuery = z.infer<typeof categoryListQuerySchema>;

/** Categoria ativa de item; `parentSlug` monta a hierarquia no cliente. */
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
  /** Tem agenda ativa com item de horário marcado: só então a tela oferece “Marcar”. */
  bookable: z.boolean(),
  /** Plano profissional vigente: destaque pago, com peso na busca. Não é verificação. */
  professional: z.boolean(),
  /** Vínculo do responsável comprovado por reivindicação aprovada; não se compra nem vem de pontos. */
  verified: z.boolean(),
  /** Medalha do nível de quem responde pelo negócio; `null` abaixo de Ouro. */
  medal: medalSchema.nullable(),
  /** `null` sem bairro escolhido ou sem localização suficiente; nunca há coordenada. */
  distanceBucket: distanceBucketSchema.nullable(),
  /** Até três itens publicados; vazio significa atendimento sob consulta. */
  items: z.array(itemHighlightSchema),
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
  professional: z.boolean(),
  verified: z.boolean(),
  medal: medalSchema.nullable(),
  distanceBucket: distanceBucketSchema.nullable(),
});
export type FavoriteBusiness = z.infer<typeof favoriteBusinessSchema>;
export const favoriteListSchema = z.array(favoriteBusinessSchema);

export const dayAvailabilityQuerySchema = z.object({
  category: slugSchema,
  date: z.iso.date(),
});
export type DayAvailabilityQuery = z.infer<typeof dayAvailabilityQuerySchema>;

export const categoryDaysQuerySchema = z
  .object({ category: slugSchema, ...dateRangeShape })
  .superRefine(refineDateRange);
export type CategoryDaysQuery = z.infer<typeof categoryDaysQuerySchema>;

/** Um item de um negócio com horários livres no dia pedido (FR-BOOKING-018). */
export const dayAvailabilitySchema = z.object({
  businessId: uuidSchema,
  businessSlug: slugSchema,
  businessName: z.string(),
  logoUrl: z.url().nullable(),
  itemId: uuidSchema,
  itemName: z.string(),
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
