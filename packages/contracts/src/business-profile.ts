import { z } from 'zod';

const offerSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  priceType: z.enum(['fixed', 'from', 'range', 'on_request']),
  priceMinMinor: z.number().int().nullable(),
  priceMaxMinor: z.number().int().nullable(),
  priceNote: z.string().nullable(),
});

/** Página de um negócio com responsável. Nunca leva endereço, coordenadas ou telefone. */
export const businessProfileSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
  cityName: z.string(),
  neighborhood: z.string().nullable(),
  categories: z.array(z.string()),
  services: z.array(offerSchema),
  products: z.array(offerSchema),
  hasWhatsapp: z.boolean(),
  /** Plano profissional vigente: é destaque pago, não verificação. */
  professional: z.boolean(),
  reviews: z.object({ average: z.number().nullable(), count: z.number().int().min(0) }),
  /** Selo da comunidade: nível 3+, 5 contratações em 90 dias, média 4,5 com 5 avaliações e sem sanção. Não é verificação. */
  communityFeatured: z.boolean(),
});
export type BusinessProfile = z.infer<typeof businessProfileSchema>;
