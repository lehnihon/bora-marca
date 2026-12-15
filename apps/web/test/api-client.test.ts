import { IDEMPOTENCY_KEY_HEADER } from '@bora-marca/contracts';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createApiClient, type Fetcher } from '../lib/api/client';
import { ApiRequestError, describeApiError } from '../lib/api/errors';
import { jsonResponse } from './helpers';

const item = z.object({ id: z.string() });

function clientWith(response: Response | Error, onUnauthenticated = vi.fn()) {
  const fetcher = vi.fn<Fetcher>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetcher,
    onUnauthenticated,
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

describe('cliente HTTP único (lib/api)', () => {
  it('desembrulha { data, meta } e valida o DTO', async () => {
    const { client, fetcher } = clientWith(
      jsonResponse(200, { data: { id: 'a1' }, meta: { requestId: 'r1' } }),
    );
    await expect(client.request('/things/a1', item)).resolves.toEqual({ id: 'a1' });
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe('/api/v1/things/a1');
    expect(init?.credentials).toBe('same-origin');
  });

  it('desembrulha lista paginada por cursor', async () => {
    const { client } = clientWith(
      jsonResponse(200, {
        data: [{ id: 'a' }, { id: 'b' }],
        meta: { requestId: 'r', page: { limit: 2, nextCursor: 'c2', hasMore: true } },
      }),
    );
    const page = await client.requestPage('/things', item);
    expect(page.items).toHaveLength(2);
    expect(page.page).toEqual({ limit: 2, nextCursor: 'c2', hasMore: true });
  });

  it('erro no envelope vira ApiRequestError tipado por code, com fieldErrors', async () => {
    const { client } = clientWith(
      jsonResponse(422, {
        error: {
          code: 'validation_failed',
          message: 'Dados inválidos',
          requestId: 'r9',
          fieldErrors: [{ path: 'phoneE164', code: 'invalid', message: 'Telefone inválido' }],
        },
      }),
    );
    const error = await captureError(
      client.request('/me/profile', item, { method: 'PATCH', body: {} }),
    );
    expect(error.code).toBe('validation_failed');
    expect(error.status).toBe(422);
    expect(error.requestId).toBe('r9');
    expect(error.fieldErrors).toHaveLength(1);
  });

  it('resposta fora do envelope vira internal_error (sucesso ou erro)', async () => {
    const ok = clientWith(jsonResponse(200, { id: 'sem-envelope' }));
    expect((await captureError(ok.client.request('/x', item))).code).toBe('internal_error');
    const html = clientWith(new Response('<html>proxy</html>', { status: 502 }));
    expect((await captureError(html.client.request('/x', item))).code).toBe('internal_error');
  });

  it('503 fora do envelope e falha de rede viram service_unavailable', async () => {
    const down = clientWith(new Response('', { status: 503 }));
    expect((await captureError(down.client.request('/x', item))).code).toBe('service_unavailable');
    const offline = clientWith(new TypeError('Failed to fetch'));
    const error = await captureError(offline.client.request('/x', item));
    expect(error.code).toBe('service_unavailable');
    expect(describeApiError(error)).toMatch(/continuam nesta tela/);
  });

  it('401 aciona o tratamento central de sessão', async () => {
    const { client, onUnauthenticated } = clientWith(
      jsonResponse(401, {
        error: { code: 'unauthenticated', message: 'Sessão ausente', requestId: 'r' },
      }),
    );
    expect((await captureError(client.request('/me', item))).code).toBe('unauthenticated');
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('429 traz mensagem de espera, decidida pelo code', async () => {
    const { client } = clientWith(
      jsonResponse(429, { error: { code: 'rate_limited', message: 'x', requestId: 'r' } }),
    );
    const error = await captureError(client.request('/x', item));
    expect(describeApiError(error)).toMatch(/Aguarde/);
  });

  it('envia Idempotency-Key gerada ou informada', async () => {
    const generated = clientWith(
      jsonResponse(200, { data: { id: 'a' }, meta: { requestId: 'r' } }),
    );
    await generated.client.request('/x', item, { method: 'POST', body: {}, idempotencyKey: true });
    const headers = generated.fetcher.mock.calls[0]?.[1].headers as Record<string, string>;
    expect(headers[IDEMPOTENCY_KEY_HEADER]).toBe('generated-key-123');
    expect(headers['content-type']).toBe('application/json');

    const fixed = clientWith(jsonResponse(200, { data: { id: 'a' }, meta: { requestId: 'r' } }));
    await fixed.client.request('/x', item, {
      method: 'POST',
      body: {},
      idempotencyKey: 'key-abc-123',
    });
    const fixedHeaders = fixed.fetcher.mock.calls[0]?.[1].headers as Record<string, string>;
    expect(fixedHeaders[IDEMPOTENCY_KEY_HEADER]).toBe('key-abc-123');
  });
});
