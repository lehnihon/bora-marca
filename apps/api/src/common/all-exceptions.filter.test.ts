import { type ArgumentsHost, NotFoundException } from '@nestjs/common';
import { apiErrorCodeSchema } from '@bora-marca/contracts';
import { describe, expect, it, vi } from 'vitest';

import { AllExceptionsFilter, STATUS_BY_CODE } from './all-exceptions.filter.js';
import { DomainError, fieldInvalid, serviceUnavailable } from './errors.js';

function run(exception: unknown) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ requestId: 'req-12345678' }),
      getResponse: () => res,
    }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(exception, host);
  return {
    status: res.status.mock.calls[0]?.[0] as number,
    body: res.json.mock.calls[0]?.[0] as unknown,
  };
}

describe('AllExceptionsFilter', () => {
  it('mapeia todo código do contrato para um status', () => {
    for (const code of apiErrorCodeSchema.options) expect(STATUS_BY_CODE[code]).toBeGreaterThan(0);
  });

  it('traduz DomainError pelo código, com fieldErrors', () => {
    expect(run(fieldInvalid('quietHoursEndLocal', 'invalid_quiet_hours', 'x'))).toEqual({
      status: 422,
      body: {
        error: {
          code: 'validation_failed',
          message: 'Dados inválidos.',
          requestId: 'req-12345678',
          fieldErrors: [{ path: 'quietHoursEndLocal', code: 'invalid_quiet_hours', message: 'x' }],
        },
      },
    });
    expect(run(serviceUnavailable()).status).toBe(503);
    expect(run(new DomainError('idempotency_key_reused')).status).toBe(409);
  });

  it('traduz exceções do Nest pelo status e erros desconhecidos como 500 sem detalhe', () => {
    expect(run(new NotFoundException('rota secreta'))).toMatchObject({
      status: 404,
      body: { error: { code: 'not_found', message: 'Recurso não encontrado.' } },
    });
    expect(run(new Error('SQL: select * from user'))).toMatchObject({
      status: 500,
      body: { error: { code: 'internal_error', message: 'Erro interno. Tente novamente.' } },
    });
  });
});
