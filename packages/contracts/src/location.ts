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
  /** Fuso IANA da cidade: define os dias oferecidos para marcar. */
  timezone: z.string(),
});
export type City = z.infer<typeof citySchema>;

export const coordinatesSchema = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export type Coordinates = z.infer<typeof coordinatesSchema>;

/** Projeção pública de um bairro; o centro (dado do OpenStreetMap) só serve para abrir o mapa. */
export const neighborhoodSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: slugSchema,
  precision: locationPrecisionSchema,
  center: coordinatesSchema,
});
export type Neighborhood = z.infer<typeof neighborhoodSchema>;

/**
 * Posição do aparelho, enviada só para descobrir o bairro e descartada na resposta: não é gravada nem registrada
 * (FR-LOCATION-002, ADR 0010).
 */
export const nearestNeighborhoodRequestSchema = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracyM: z.number().int().min(0).max(100_000),
});
export type NearestNeighborhoodRequest = z.infer<typeof nearestNeighborhoodRequestSchema>;

/** `null` quando a posição é imprecisa demais ou fica longe dos bairros da cidade: o cliente escolhe o bairro à mão. */
export const nearestNeighborhoodSchema = z.object({ neighborhood: neighborhoodSchema.nullable() });
export type NearestNeighborhood = z.infer<typeof nearestNeighborhoodSchema>;

export const coordinatesSourceSchema = z.enum([
  'device_gps',
  'manual_pin',
  'geocoded_address',
  'neighborhood_centroid',
  'city_centroid',
]);
export type CoordinatesSource = z.infer<typeof coordinatesSourceSchema>;

/** `neighborhood_only`: só o bairro aparece; o endereço é liberado apenas a quem tem um atendimento. */
export const locationVisibilitySchema = z.enum(['exact', 'neighborhood_only']);
export type LocationVisibility = z.infer<typeof locationVisibilitySchema>;

/** Ponto marcado pelo responsável: no mapa ou pela posição do aparelho (ADR 0028). */
export const locationPinSchema = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  source: z.enum(['device_gps', 'manual_pin']),
  /** Só a posição do aparelho tem margem de erro. */
  accuracyM: z.number().int().min(0).max(100_000).nullable(),
});
export type LocationPin = z.infer<typeof locationPinSchema>;

/**
 * Unidade principal vista por quem administra o negócio. O ponto volta só para essa pessoa, para o mapa
 * abrir nele; perfil público e busca nunca recebem coordenadas.
 */
export const businessLocationSchema = z.object({
  citySlug: slugSchema,
  addressLine1: z.string().nullable(),
  addressLine2: z.string().nullable(),
  postalCode: z.string().nullable(),
  neighborhoodSlug: slugSchema.nullable(),
  visibility: locationVisibilitySchema,
  precision: locationPrecisionSchema,
  source: coordinatesSourceSchema.nullable(),
  /** `null` quando só há o centro do bairro. */
  point: locationPinSchema.nullable(),
});
export type BusinessLocation = z.infer<typeof businessLocationSchema>;

const addressLine = z.string().trim().min(1).max(160).nullable();

export const updateBusinessLocationSchema = z.strictObject({
  addressLine1: addressLine,
  addressLine2: addressLine,
  postalCode: z
    .string()
    .regex(/^\d{8}$/)
    .nullable(),
  neighborhoodSlug: slugSchema.nullable(),
  visibility: locationVisibilitySchema,
  /** Obrigatório; `null` só vale para manter o ponto já gravado sem mudar o endereço. */
  pin: locationPinSchema.nullable(),
});
export type UpdateBusinessLocation = z.infer<typeof updateBusinessLocationSchema>;

/** Endereço digitado, para achar onde abrir o mapa (ADR 0028). */
export const addressSearchRequestSchema = z.strictObject({
  addressLine1: z.string().trim().min(1).max(160),
});
export type AddressSearchRequest = z.infer<typeof addressSearchRequestSchema>;

/** `null` quando não acha o endereço na cidade do negócio. */
export const addressSearchSchema = z.object({ point: coordinatesSchema.nullable() });
export type AddressSearch = z.infer<typeof addressSearchSchema>;

/** O que há no ponto marcado, para preencher os campos vazios; `null` no que não se sabe. */
export const addressReverseSchema = z.object({
  addressLine1: z.string().nullable(),
  postalCode: z.string().nullable(),
  neighborhoodSlug: slugSchema.nullable(),
});
export type AddressReverse = z.infer<typeof addressReverseSchema>;
