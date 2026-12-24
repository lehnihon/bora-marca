import {
  dataEnvelopeSchema,
  IDEMPOTENCY_KEY_HEADER,
  pageEnvelopeSchema,
  type PageMeta,
} from '@bora-marca/contracts';
import type { z } from 'zod';

import { ApiRequestError, networkError, toApiRequestError } from './errors';

/**
 * Cliente HTTP único do web app (ARCHITECTURE §9.3). Fala com `/api/v1` no mesmo domínio
 * (proxy do Next): o cookie de sessão HttpOnly segue automaticamente, sem token em JS.
 */
export interface ApiRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly body?: unknown;
  /** Mutação repetível: envia `Idempotency-Key` (gera uma se não for informada). */
  readonly idempotencyKey?: string | true;
  readonly signal?: AbortSignal;
}

export type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

export interface ApiClientConfig {
  readonly baseUrl: string;
  readonly fetcher?: Fetcher;
  /** Chamado em `401`; o padrão do browser leva ao login preservando o destino. */
  readonly onUnauthenticated?: () => void;
  readonly createIdempotencyKey?: () => string;
}

export interface Page<T> {
  readonly items: T[];
  readonly page: PageMeta;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

export function createApiClient(config: ApiClientConfig) {
  const fetcher: Fetcher = config.fetcher ?? ((input, init) => fetch(input, init));
  const newKey = config.createIdempotencyKey ?? (() => crypto.randomUUID());

  const inFlight = new Map<string, Promise<unknown>>();

  /** Clique duplo não repete a mutação: a segunda chamada idêntica recebe a mesma resposta. */
  function send(path: string, options: ApiRequestOptions): Promise<unknown> {
    const method = options.method ?? 'GET';
    if (method === 'GET' || options.signal) return dispatch(path, options);
    const key = JSON.stringify([method, path, options.body, options.idempotencyKey]);
    let pending = inFlight.get(key);
    if (!pending) {
      pending = dispatch(path, options).finally(() => inFlight.delete(key));
      inFlight.set(key, pending);
    }
    return pending;
  }

  async function dispatch(path: string, options: ApiRequestOptions): Promise<unknown> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.idempotencyKey) {
      headers[IDEMPOTENCY_KEY_HEADER] =
        options.idempotencyKey === true ? newKey() : options.idempotencyKey;
    }
    const init: RequestInit = {
      method: options.method ?? 'GET',
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    if (options.signal) init.signal = options.signal;

    let response: Response;
    try {
      response = await fetcher(`${config.baseUrl}${path}`, init);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw networkError();
    }
    const body = await readJson(response);
    if (!response.ok) {
      const apiError = toApiRequestError(response.status, body);
      if (apiError.code === 'unauthenticated') config.onUnauthenticated?.();
      throw apiError;
    }
    return body;
  }

  return {
    /** Recurso único: desembrulha `{ data, meta }` validando o DTO. */
    async request<T extends z.ZodType>(
      path: string,
      schema: T,
      options: ApiRequestOptions = {},
    ): Promise<z.infer<T>> {
      const parsed = dataEnvelopeSchema(schema).safeParse(await send(path, options));
      if (!parsed.success) throw outOfEnvelope();
      return (parsed.data as { data: z.infer<T> }).data;
    },
    /** Lista paginada por cursor: desembrulha `{ data: [], meta: { page } }`. */
    async requestPage<T extends z.ZodType>(
      path: string,
      item: T,
      options: ApiRequestOptions = {},
    ): Promise<Page<z.infer<T>>> {
      const parsed = pageEnvelopeSchema(item).safeParse(await send(path, options));
      if (!parsed.success) throw outOfEnvelope();
      const envelope = parsed.data as { data: z.infer<T>[]; meta: { page: PageMeta } };
      return { items: envelope.data, page: envelope.meta.page };
    },
  };
}

function outOfEnvelope(): ApiRequestError {
  return new ApiRequestError({
    code: 'internal_error',
    status: 200,
    message: 'Resposta fora do envelope da API.',
  });
}

export type ApiClient = ReturnType<typeof createApiClient>;

function redirectToSignIn(): void {
  const next = `${window.location.pathname}${window.location.search}`;
  // Navegação completa de propósito: descarta estado de cliente da sessão expirada.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/sign-in?next=${encodeURIComponent(next)}`);
}

/** Instância do browser: mesma origem, 401 central leva ao login. */
export const api: ApiClient = createApiClient({
  baseUrl: '/api/v1',
  onUnauthenticated: () => {
    if (typeof window !== 'undefined') redirectToSignIn();
  },
});
