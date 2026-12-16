import { IDEMPOTENCY_KEY_HEADER } from '@bora-marca/contracts';
import { z } from 'zod';

import { createApiClient, type Fetcher } from '../lib/api/client';
import { ApiRequestError, describeApiError } from '../lib/api/errors';
import { jsonResponse } from './helpers';

jest.mock('../lib/auth/client', () => ({ authClient: { getCookie: jest.fn() } }));
jest.mock('../lib/auth/session', () => ({ handleUnauthenticated: jest.fn() }));

const item = z.object({ id: z.string() });

function clientWith(
  response: Response | Error,
  sessionHeaders: () => Promise<Record<string, string>> = () => Promise.resolve({}),
) {
  const fetcher = jest.fn<ReturnType<Fetcher>, Parameters<Fetcher>>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  const onUnauthenticated = jest.fn();
  const client = createApiClient({
    baseUrl: 'http://localhost:3000/api/v1',
    fetcher,
    onUnauthenticated,
    sessionHeaders,
    createIdempotencyKey: () => 'generated-key-123',
  });
  return { client, fetcher, onUnauthenticated };
}

async function captureError(promise: Promise<unknown>): Promise<ApiRequestError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiRequestError) return error;
    throw error;
  }
  throw new Error('esperava ApiRequestError');
}

describe('cliente HTTP único do app (lib/api)', () => {
  it('envia a sessão do SecureStore como Cookie + expo-origin, sem cookie jar', async () => {
    const { client, fetcher } = clientWith(
      jsonResponse(200, { data: { id: 'a1' }, meta: { requestId: 'r1' } }),
      () =>
        Promise.resolve({ cookie: 'better-auth.session_token=abc', 'expo-origin': 'boramarca://' }),
    );
    await expect(client.request('/things/a1', item)).resolves.toEqual({ id: 'a1' });
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe('http://localhost:3000/api/v1/things/a1');
    expect(init?.credentials).toBe('omit');
    expect(init?.headers).toMatchObject({
      cookie: 'better-auth.session_token=abc',
      'expo-origin': 'boramarca://',
    });
  });

  it('mutação leva Idempotency-Key e corpo JSON', async () => {
    const { client, fetcher } = clientWith(
      jsonResponse(200, { data: { id: 'a1' }, meta: { requestId: 'r1' } }),
    );
    await client.request('/things', item, {
      method: 'POST',
      body: { name: 'x' },
      idempotencyKey: true,
    });
    const [, init] = fetcher.mock.calls[0] ?? [];
    expect(init?.headers).toMatchObject({
      [IDEMPOTENCY_KEY_HEADER]: 'generated-key-123',
      'content-type': 'application/json',
    });
    expect(init?.body).toBe(JSON.stringify({ name: 'x' }));
  });

  it('422 vira erro tipado por code com fieldErrors', async () => {
    const { client } = clientWith(
      jsonResponse(422, {
        error: {
          code: 'validation_failed',
          message: 'Dados inválidos.',
          requestId: 'r2',
          fieldErrors: [{ path: 'phone', code: 'invalid', message: 'Telefone inválido.' }],
        },
      }),
    );
    const error = await captureError(
      client.request('/me/profile', item, { method: 'PATCH', body: {} }),
    );
    expect(error.code).toBe('validation_failed');
    expect(error.fieldErrors).toEqual([
      { path: 'phone', code: 'invalid', message: 'Telefone inválido.' },
    ]);
  });

  it('resposta fora do envelope vira internal_error, no sucesso ou no erro', async () => {
    for (const status of [200, 409]) {
      const { client } = clientWith(jsonResponse(status, { id: 'a1' }));
      const error = await captureError(client.request('/things/a1', item));
      expect(error.code).toBe('internal_error');
    }
  });

  it('401 limpa a sessão local (onUnauthenticated) e rejeita', async () => {
    const { client, onUnauthenticated } = clientWith(
      jsonResponse(401, {
        error: { code: 'unauthenticated', message: 'Sessão ausente.', requestId: 'r3' },
      }),
    );
    const error = await captureError(client.request('/me', item));
    expect(error.code).toBe('unauthenticated');
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('falha de rede vira erro de rede com mensagem em PT-BR', async () => {
    const { client } = clientWith(new TypeError('Network request failed'));
    const error = await captureError(client.request('/me', item));
    expect(error.code).toBe('service_unavailable');
    expect(describeApiError(error)).toMatch(/conexão/i);
  });
});
