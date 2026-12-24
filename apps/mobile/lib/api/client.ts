import {
  dataEnvelopeSchema,
  IDEMPOTENCY_KEY_HEADER,
  pageEnvelopeSchema,
  type PageMeta,
} from '@bora-marca/contracts';
import * as Crypto from 'expo-crypto';
import type { z } from 'zod';

import { apiUrl, nativeOrigin } from '../env';
import { authClient } from '../auth/client';
import { handleUnauthenticated } from '../auth/session';
import { ApiRequestError, networkError, toApiRequestError } from './errors';

/** Header que identifica o app nativo para o origin check da API (sem `Origin` no fetch nativo). */
export const NATIVE_ORIGIN_HEADER = 'expo-origin';

/**
 * Cliente HTTP único do app (ARCHITECTURE §9.3). A sessão vem do SecureStore pelo Better Auth
 * Expo e segue como header `Cookie` + `expo-origin` (a API só aceita esse header sem `Origin`).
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
  /** Chamado em `401` (no app: limpa a sessão local e volta ao login). */
  readonly onUnauthenticated?: () => void;
  readonly createIdempotencyKey?: () => string;
  /** Headers de sessão por chamada (lidos na hora, para refletir login/logout). */
  readonly sessionHeaders?: () => Promise<Record<string, string>>;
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
  // Hermes não tem Web Crypto: UUID v4 com gerador seguro do sistema via expo-crypto.
  const newKey = config.createIdempotencyKey ?? (() => Crypto.randomUUID());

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
    const headers: Record<string, string> = {
      accept: 'application/json',
      ...(await config.sessionHeaders?.()),
    };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.idempotencyKey) {
      headers[IDEMPOTENCY_KEY_HEADER] =
        options.idempotencyKey === true ? newKey() : options.idempotencyKey;
    }
    const init: RequestInit = {
      method: options.method ?? 'GET',
      headers,
      // Sem cookie jar nativo: a sessão vai explícita em `sessionHeaders`.
      credentials: 'omit',
    };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    if (options.signal) init.signal = options.signal;

    let response: Response;
    try {
      response = await fetcher(`${config.baseUrl}${path}`, init);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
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

/** Instância do app: sessão do SecureStore; `401` limpa a sessão local e volta ao login. */
export const api: ApiClient = createApiClient({
  baseUrl: `${apiUrl}/api/v1`,
  sessionHeaders: async () => {
    const cookie = await authClient.getCookie();
    return cookie ? { cookie, [NATIVE_ORIGIN_HEADER]: nativeOrigin() } : {};
  },
  onUnauthenticated: () => {
    void handleUnauthenticated();
  },
});
