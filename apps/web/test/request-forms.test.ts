import { createQuoteSchema, createServiceRequestSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import {
  NO_SERVICE,
  requestFormSchema,
  type RequestFormValues,
  toCreateQuote,
  toCreateRequest,
} from '../screens/requests/request-forms';

const values: RequestFormValues = {
  categorySlug: 'eletrica',
  serviceId: NO_SERVICE,
  description: 'Preciso trocar a fiação da cozinha.',
  urgency: 'standard',
  context: 'home_service',
  addressLine: 'Rua das Flores, 10',
  district: 'Centro',
  destinationLine: '',
  destinationDistrict: '',
  preferredDate: '20/01/2030',
};

describe('formulários de orçamento', () => {
  it('envia o contrato canônico, sem máscara', () => {
    const body = toCreateRequest('negocio', values);
    expect(createServiceRequestSchema.parse(body)).toMatchObject({
      serviceId: null,
      preferredDate: '2030-01-20',
      address: { line: 'Rua das Flores, 10', district: 'Centro' },
      destination: null,
    });
    const quote = toCreateQuote({
      amount: 250.5,
      description: 'Troca completa da fiação.',
      conditions: '',
      travelTerms: '',
      validUntil: '31/01/2030',
    });
    expect(createQuoteSchema.parse(quote)).toMatchObject({
      amountMinor: 25_050,
      conditions: null,
      validUntil: '2030-01-31',
    });
  });

  it('exige endereço só quando o atendimento é no endereço', () => {
    const empty = { ...values, addressLine: '', district: '' };
    expect(requestFormSchema.safeParse(empty).success).toBe(false);
    expect(requestFormSchema.safeParse({ ...empty, context: 'general' }).success).toBe(true);
  });
});
