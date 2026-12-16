import { updateBusinessLocationSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import {
  locationFormSchema,
  toLocationFormValues,
  toUpdateLocation,
} from '../screens/business/location-form';

const empty = toLocationFormValues({
  citySlug: 'socorro',
  addressLine1: null,
  addressLine2: null,
  postalCode: null,
  neighborhoodSlug: null,
  visibility: 'neighborhood_only',
  precision: 'city',
  source: null,
});

describe('formulário de localização', () => {
  it('campos vazios viram nulos num pedido aceito pelo contrato', () => {
    const body = toUpdateLocation(empty, null);
    expect(body).toMatchObject({ addressLine1: null, postalCode: null, neighborhoodSlug: null });
    expect(updateBusinessLocationSchema.safeParse(body).success).toBe(true);
  });

  it('exige o CEP inteiro quando informado', () => {
    expect(locationFormSchema.safeParse({ ...empty, postalCode: '1396' }).success).toBe(false);
    expect(locationFormSchema.safeParse({ ...empty, postalCode: '13960000' }).success).toBe(true);
  });
});
