import { describe, expect, it } from 'vitest';

import { DomainError } from '../../common/errors.js';
import { assertValidQuietHours } from './user-profile.rules.js';

describe('assertValidQuietHours', () => {
  it('aceita intervalos que cruzam a meia-noite', () => {
    expect(() => {
      assertValidQuietHours('22:00', '07:30');
    }).not.toThrow();
  });

  it('recusa início igual ao fim com erro de campo endereçável', () => {
    try {
      assertValidQuietHours('21:00', '21:00');
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect(error).toMatchObject({
        code: 'validation_failed',
        fieldErrors: [{ path: 'quietHoursEndLocal', code: 'invalid_quiet_hours' }],
      });
    }
  });
});
