import { z } from 'zod';

import { slugSchema } from './location.js';

/** Página mínima de perfil não reivindicado (FR-PROFILE-001): sem contato, mídia, catálogo ou agenda. */
export const unclaimedProfileSchema = z.object({
  slug: slugSchema,
  name: z.string(),
  cityName: z.string(),
  neighborhood: z.string().nullable(),
  categories: z.array(z.string()),
  source: z.object({
    name: z.string().nullable(),
    url: z.url().nullable(),
    attribution: z.string().nullable(),
    collectedAt: z.iso.datetime(),
  }),
});
export type UnclaimedProfile = z.infer<typeof unclaimedProfileSchema>;
