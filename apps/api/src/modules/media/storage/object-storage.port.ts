/**
 * Port de object storage (ADR 0008, ARCHITECTURE §5.2). O domínio de mídia só conhece esta interface; o driver
 * `local` grava em disco no desenvolvimento e o adapter DigitalOcean Spaces (S3) entra em staging/produção sem
 * mudar casos de uso, banco ou clientes.
 *
 * Chaves seguem os prefixos do ADR: `private/uploads/*` (bruto, não confiável), `private/media/*` (master e
 * derivados normalizados) e `public/profiles/*` (somente derivados Pro publicados).
 */
export type StorageProvider = 'local' | 'spaces';

/** Requisição pré-assinada que o cliente executa direto contra o storage, sem passar binário pela API. */
export interface PresignedRequest {
  readonly method: 'PUT' | 'GET';
  readonly url: string;
  /** Cabeçalhos que o cliente deve enviar exatamente (ex.: `content-type` assinado). */
  readonly headers: Readonly<Record<string, string>>;
  readonly expiresAt: Date;
}

export interface StoredObject {
  readonly byteSize: number;
  readonly contentType: string | null;
}

export interface ObjectStoragePort {
  readonly provider: StorageProvider;
  /** URL de upload direto para uma chave privada; o storage recusa corpo acima de `maxBytes` quando consegue. */
  createUploadUrl(input: {
    readonly key: string;
    readonly contentType: string;
    readonly maxBytes: number;
    readonly expiresInSeconds: number;
  }): Promise<PresignedRequest>;
  /** URL curta de leitura de objeto privado; a autorização do recurso é feita antes, pela API. */
  createDownloadUrl(input: {
    readonly key: string;
    readonly expiresInSeconds: number;
  }): Promise<PresignedRequest>;
  head(key: string): Promise<StoredObject | null>;
  /** Lê o objeto inteiro; falha se passar de `maxBytes` (proteção contra objeto maior que o declarado). */
  read(key: string, maxBytes: number): Promise<Buffer>;
  write(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Idempotente: apagar chave inexistente não é erro. */
  delete(key: string): Promise<void>;
}

export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');

/** Chaves aceitas pelo storage: minúsculas, sem `..`, sem barra inicial, dentro de um prefixo conhecido. */
const KEY_PATTERN =
  /^(private\/(uploads|media)|public\/profiles)\/[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/;

export function assertStorageKey(key: string): void {
  if (!KEY_PATTERN.test(key) || key.includes('..')) {
    throw new Error('invalid storage key');
  }
}

export class ObjectTooLargeError extends Error {
  override readonly name = 'ObjectTooLargeError';
}
