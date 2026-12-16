import { z } from 'zod';

import { uuidSchema } from './primitives.js';

/** Precisão de uma coordenada (DATABASE_SCHEMA §4.2, ADR 0010). */
export const locationPrecisionSchema = z.enum(['exact', 'street', 'neighborhood', 'city']);
export type LocationPrecision = z.infer<typeof locationPrecisionSchema>;

/** Distância sempre em faixas: a distância exata é interna (FR-LOCATION-005/006). */
export const distanceBucketSchema = z.enum([
  'under_1km',
  '1_to_2km',
  '2_to_5km',
  '5_to_10km',
  '10_to_20km',
  'over_20km',
]);
export type DistanceBucket = z.infer<typeof distanceBucketSchema>;

export const slugSchema = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug inválido');

/** Cidade ativa, para o cliente escolher onde buscar. */
export const citySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: slugSchema,
});
export type City = z.infer<typeof citySchema>;

/** Projeção pública de um bairro: sem centroide, que só é usado no servidor. */
export const neighborhoodSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: slugSchema,
  precision: locationPrecisionSchema,
});
export type Neighborhood = z.infer<typeof neighborhoodSchema>;
