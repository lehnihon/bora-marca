import {
  type BusinessLocation,
  locationVisibilitySchema,
  type UpdateBusinessLocation,
} from '@bora-marca/contracts';
import { z } from 'zod';

export const NO_NEIGHBORHOOD = 'none';

export const locationFormSchema = z.object({
  postalCode: z.string().regex(/^(\d{8})?$/, 'Informe os 8 números do CEP.'),
  addressLine1: z.string().trim().max(160, 'Use até 160 caracteres.'),
  addressLine2: z.string().trim().max(160, 'Use até 160 caracteres.'),
  neighborhood: z.string(),
  visibility: locationVisibilitySchema,
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;

export const locationFormFields = [
  'postalCode',
  'addressLine1',
  'addressLine2',
  'neighborhood',
  'visibility',
] as const;

export const toLocationFormValues = (location: BusinessLocation): LocationFormValues => ({
  postalCode: location.postalCode ?? '',
  addressLine1: location.addressLine1 ?? '',
  addressLine2: location.addressLine2 ?? '',
  neighborhood: location.neighborhoodSlug ?? NO_NEIGHBORHOOD,
  visibility: location.visibility,
});

export const toUpdateLocation = (
  values: LocationFormValues,
  gps: UpdateBusinessLocation['gps'],
): UpdateBusinessLocation => ({
  postalCode: values.postalCode || null,
  addressLine1: values.addressLine1.trim() || null,
  addressLine2: values.addressLine2.trim() || null,
  neighborhoodSlug: values.neighborhood === NO_NEIGHBORHOOD ? null : values.neighborhood,
  visibility: values.visibility,
  gps,
});
