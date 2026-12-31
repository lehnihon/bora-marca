import { updateBusinessLocationSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import {
  encodePin,
  fillFromPoint,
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
  point: null,
});
const pin = { latitude: -22.59, longitude: -46.53, source: 'manual_pin', accuracyM: null } as const;

describe('formulário de localização', () => {
  it('campos vazios viram nulos num pedido aceito pelo contrato', () => {
    const body = toUpdateLocation(empty);
    expect(body).toMatchObject({ addressLine1: null, postalCode: null, neighborhoodSlug: null });
    expect(updateBusinessLocationSchema.safeParse(body).success).toBe(true);
  });

  it('exige o CEP inteiro quando informado', () => {
    const marked = { ...empty, pin: encodePin(pin) };
    expect(locationFormSchema.safeParse({ ...marked, postalCode: '1396' }).success).toBe(false);
    expect(locationFormSchema.safeParse({ ...marked, postalCode: '13960000' }).success).toBe(true);
  });

  it('não vale sem o ponto no mapa, e o ponto marcado vai no envio', () => {
    expect(locationFormSchema.safeParse(empty).success).toBe(false);
    expect(toUpdateLocation({ ...empty, pin: encodePin(pin) }).pin).toEqual(pin);
  });

  const found = {
    addressLine1: 'Rua Do Teste, 16',
    postalCode: '13960000',
    neighborhoodSlug: 'centro',
  };

  it('o ponto preenche só o que está vazio', () => {
    expect(fillFromPoint(empty, found)).toEqual({
      values: {
        ...empty,
        addressLine1: 'Rua Do Teste, 16',
        postalCode: '13960000',
        neighborhood: 'centro',
      },
      suggestion: null,
    });
  });

  it('rua digitada não é sobrescrita: a mesma rua fica calada, outra vira sugestão', () => {
    const same = fillFromPoint({ ...empty, addressLine1: 'rua do teste, 20' }, found);
    expect(same.values.addressLine1).toBe('rua do teste, 20');
    expect(same.suggestion).toBeNull();
    const other = fillFromPoint({ ...empty, addressLine1: 'Avenida Outra, 5' }, found);
    expect(other.values.addressLine1).toBe('Avenida Outra, 5');
    expect(other.suggestion).toBe('Rua Do Teste, 16');
  });
});
