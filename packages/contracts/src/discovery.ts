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
