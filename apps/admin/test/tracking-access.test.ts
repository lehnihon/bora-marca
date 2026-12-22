import { describe, expect, it } from 'vitest';

import { toAccessRequest } from '../screens/tracking/tracking-forms';

describe('acesso do suporte à localização', () => {
  const values = {
    sourceType: 'appointment' as const,
    sourceId: ' 6f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10 ',
    caseReference: 'CASO-1',
    justification: 'Cliente relatou que o profissional não chegou.',
    minutes: '30' as const,
  };

  it('envia o prazo como número e o identificador sem espaços', () => {
    expect(toAccessRequest(values)).toEqual({
      ...values,
      sourceId: '6f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10',
      minutes: 30,
    });
  });

  it('exige caso e justificativa', () => {
    expect(() => toAccessRequest({ ...values, caseReference: '' })).toThrow();
    expect(() => toAccessRequest({ ...values, justification: 'curto' })).toThrow();
  });
});
