import {
  type AddressReverse,
  type BusinessLocation,
  type LocationPin,
  locationPinSchema,
  locationVisibilitySchema,
  type UpdateBusinessLocation,
} from '@bora-marca/contracts';
import { z } from 'zod';

export const NO_NEIGHBORHOOD = 'none';

/**
 * O ponto vai no formulário como texto: o bit-form devolve uma cópia de cada objeto lido, e o campo
 * entraria em laço de atualização. Texto vazio: ainda não marcado.
 */
export const encodePin = (pin: LocationPin | null): string => (pin ? JSON.stringify(pin) : '');
export function decodePin(value: string): LocationPin | null {
  if (!value) return null;
  return locationPinSchema.parse(JSON.parse(value));
}

export const locationFormSchema = z.object({
  postalCode: z.string().regex(/^(\d{8})?$/, 'Informe os 8 números do CEP.'),
  addressLine1: z.string().trim().max(160, 'Use até 160 caracteres.'),
  addressLine2: z.string().trim().max(160, 'Use até 160 caracteres.'),
  neighborhood: z.string(),
  visibility: locationVisibilitySchema,
  pin: z.string().min(1, 'Marque no mapa onde fica o seu negócio.'),
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;

export const locationFormFields = [
  'postalCode',
  'addressLine1',
  'addressLine2',
  'neighborhood',
  'visibility',
  'pin',
] as const;

export const toLocationFormValues = (location: BusinessLocation): LocationFormValues => ({
  postalCode: location.postalCode ?? '',
  addressLine1: location.addressLine1 ?? '',
  addressLine2: location.addressLine2 ?? '',
  neighborhood: location.neighborhoodSlug ?? NO_NEIGHBORHOOD,
  visibility: location.visibility,
  pin: encodePin(location.point),
});

export const toUpdateLocation = (values: LocationFormValues): UpdateBusinessLocation => ({
  postalCode: values.postalCode || null,
  addressLine1: values.addressLine1.trim() || null,
  addressLine2: values.addressLine2.trim() || null,
  neighborhoodSlug: values.neighborhood === NO_NEIGHBORHOOD ? null : values.neighborhood,
  visibility: values.visibility,
  pin: decodePin(values.pin),
});

/** Compara ruas sem ligar para acento, caixa e pontuação. */
const plain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * O que veio do ponto preenche só o que está vazio. Rua já digitada e diferente volta como sugestão,
 * para a pessoa decidir.
 */
export function fillFromPoint(
  values: LocationFormValues,
  found: AddressReverse,
): { readonly values: LocationFormValues; readonly suggestion: string | null } {
  const road = found.addressLine1?.split(',')[0] ?? '';
  const typed = values.addressLine1.trim();
  return {
    values: {
      ...values,
      addressLine1: typed || (found.addressLine1 ?? ''),
      postalCode: values.postalCode || (found.postalCode ?? ''),
      neighborhood:
        values.neighborhood === NO_NEIGHBORHOOD
          ? (found.neighborhoodSlug ?? NO_NEIGHBORHOOD)
          : values.neighborhood,
    },
    suggestion: typed && road && !plain(typed).includes(plain(road)) ? found.addressLine1 : null,
  };
}

/** A pessoa pediu o endereço do ponto no lugar do que digitou. */
export const replaceWithFound = (
  values: LocationFormValues,
  found: AddressReverse,
): LocationFormValues => ({
  ...values,
  addressLine1: found.addressLine1 ?? values.addressLine1,
  postalCode: found.postalCode ?? values.postalCode,
  neighborhood: found.neighborhoodSlug ?? values.neighborhood,
});
