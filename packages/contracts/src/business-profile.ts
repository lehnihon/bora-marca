import { z } from 'zod';

import { distanceBucketSchema } from './location.js';

import { itemActionSchema } from './item.js';

const offerSchema = z.object({
  id: z.uuid(),
  /** Zero para o que não ocupa agenda. */
  durationMinutes: z.number().int().min(0),
  name: z.string(),
  action: itemActionSchema,
  description: z.string().nullable(),
  priceType: z.enum(['fixed', 'from', 'range', 'on_request']),
  priceMinMinor: z.number().int().nullable(),
  priceMaxMinor: z.number().int().nullable(),
  priceNote: z.string().nullable(),
  /** Fotos do item em ordem de envio, por URL curta. */
  photoUrls: z.array(z.string()),
  photoAlts: z.array(z.string().nullable()),
});

/** Página de um negócio com responsável. Nunca leva endereço, coordenadas ou telefone. */
export const businessProfileSchema = z.object({
  /** Fuso da cidade, para dizer se atende hoje. */
  timezone: z.string(),
  /** Identificador do negócio, usado para favoritar. */
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  coverAlt: z.string().nullable(),
  /** Galeria em ordem de envio, sem a capa. */
  galleryUrls: z.array(z.string()),
  galleryAlts: z.array(z.string().nullable()),
  cityName: z.string(),
  neighborhood: z.string().nullable(),
  /** Só para quem está logado e informou de onde está; nunca há coordenada. */
  distanceBucket: distanceBucketSchema.nullable(),
  categories: z.array(z.string()),
  items: z.array(offerSchema),
  hasWhatsapp: z.boolean(),
  /** Horários de atendimento do negócio (0 = domingo), sem endereço. Vazio quando não informados. */
  hours: z.array(
    z.object({
      weekday: z.number().int().min(0).max(6),
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/),
    }),
  ),
  /** Aceita reserva de horário agora (há item de horário marcado publicado). */
  acceptsBooking: z.boolean(),
  /** Plano profissional vigente: é destaque pago, não verificação. */
  professional: z.boolean(),
  /** Vínculo do responsável comprovado por reivindicação aprovada; não se compra nem vem de pontos. */
  verified: z.boolean(),
  reviews: z.object({ average: z.number().nullable(), count: z.number().int().min(0) }),
  /** Selo da comunidade: nível 3+, 5 contratações em 90 dias, média 4,5 com 5 avaliações e sem sanção. Não é verificação. */
  communityFeatured: z.boolean(),
  /** No perfil público só o Diamante aparece. */
  diamond: z.boolean(),
});
export type BusinessProfile = z.infer<typeof businessProfileSchema>;

/** Lista dos perfis com página pública (plano profissional vigente), para o sitemap. Só slug e data. */
export const publicProfileIndexSchema = z.array(
  z.object({ slug: z.string(), updatedAt: z.iso.datetime() }),
);
export type PublicProfileIndex = z.infer<typeof publicProfileIndexSchema>;
