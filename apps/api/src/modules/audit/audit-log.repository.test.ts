import { describe, expect, it } from 'vitest';

import { redact } from './audit-log.repository.js';

describe('redact', () => {
  it('remove segredos e coordenadas em qualquer nível', () => {
    expect(
      redact({
        role: 'admin',
        password: 'x',
        nested: {
          sessionToken: 'abc',
          otpCode: '123456',
          latitude: -22.59,
          items: [{ accessToken: 't' }],
        },
      }),
    ).toEqual({
      role: 'admin',
      password: '[redacted]',
      nested: {
        sessionToken: '[redacted]',
        otpCode: '[redacted]',
        latitude: '[redacted]',
        items: [{ accessToken: '[redacted]' }],
      },
    });
  });
});
