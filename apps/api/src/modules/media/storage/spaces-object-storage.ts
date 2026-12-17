import { createHash, createHmac } from 'node:crypto';

import {
  assertStorageKey,
  type ObjectStoragePort,
  ObjectTooLargeError,
  type PresignedRequest,
  type StoredObject,
} from './object-storage.port.js';

export interface SpacesSettings {
  /** Ex.: `nyc3.digitaloceanspaces.com` (sem o nome do Space). */
  readonly endpointHost: string;
  readonly region: string;
  readonly bucket: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
}

const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const hmac = (key: string | Buffer, value: string) =>
  createHmac('sha256', key).update(value).digest();
/** RFC 3986: o que o SigV4 exige, diferente do `encodeURIComponent`. */
const encode = (value: string) =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );

/**
 * Adapter do DigitalOcean Spaces (S3 compatível), com estilo virtual-host (`forcePathStyle: false`). Assina com
 * AWS Signature V4 usando só `node:crypto` e `fetch`, sem SDK. As chaves seguem os mesmos prefixos do driver
 * local; objetos em `private/` nunca recebem ACL pública.
 */
export class SpacesObjectStorage implements ObjectStoragePort {
  readonly provider = 'spaces' as const;

  constructor(
    private readonly settings: SpacesSettings,
    private readonly now: () => Date = () => new Date(),
    private readonly request: typeof fetch = fetch,
  ) {}

  createUploadUrl(input: {
    key: string;
    contentType: string;
    maxBytes: number;
    expiresInSeconds: number;
  }): Promise<PresignedRequest> {
    assertStorageKey(input.key);
    // O S3 não assina limite de tamanho em PUT: `content-length` é assinado pelo cliente e conferido ao concluir.
    return Promise.resolve(
      this.presign('PUT', input.key, input.expiresInSeconds, { 'content-type': input.contentType }),
    );
  }

  createDownloadUrl(input: { key: string; expiresInSeconds: number }): Promise<PresignedRequest> {
    assertStorageKey(input.key);
    return Promise.resolve(this.presign('GET', input.key, input.expiresInSeconds, {}));
  }

  async head(key: string): Promise<StoredObject | null> {
    const response = await this.signed('HEAD', key);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`spaces head ${String(response.status)}`);
    return {
      byteSize: Number(response.headers.get('content-length') ?? 0),
      contentType: response.headers.get('content-type'),
    };
  }

  async read(key: string, maxBytes: number): Promise<Buffer> {
    const response = await this.signed('GET', key);
    if (!response.ok) throw new Error(`spaces get ${String(response.status)}`);
    const declared = Number(response.headers.get('content-length') ?? 0);
    if (declared > maxBytes) throw new ObjectTooLargeError('object exceeds maxBytes');
    const body = Buffer.from(await response.arrayBuffer());
    if (body.length > maxBytes) throw new ObjectTooLargeError('object exceeds maxBytes');
    return body;
  }

  async write(key: string, body: Buffer, contentType: string): Promise<void> {
    const response = await this.signed('PUT', key, body, { 'content-type': contentType });
    if (!response.ok) throw new Error(`spaces put ${String(response.status)}`);
  }

  async delete(key: string): Promise<void> {
    const response = await this.signed('DELETE', key);
    if (!response.ok && response.status !== 404) {
      throw new Error(`spaces delete ${String(response.status)}`);
    }
  }

  /** Cabeçalhos `host` e `x-amz-*` entram na assinatura; o `host` é o do Space (virtual-host). */
  private get host(): string {
    return `${this.settings.bucket}.${this.settings.endpointHost}`;
  }

  private canonicalPath(key: string): string {
    return `/${key.split('/').map(encode).join('/')}`;
  }

  private scope(date: string): string {
    return `${date}/${this.settings.region}/s3/aws4_request`;
  }

  private signingKey(date: string): Buffer {
    const dated = hmac(`AWS4${this.settings.secretAccessKey}`, date);
    return hmac(hmac(hmac(dated, this.settings.region), 's3'), 'aws4_request');
  }

  /** Assinatura na query string (URL curta que o cliente usa direto). */
  presign(
    method: 'PUT' | 'GET',
    key: string,
    expiresInSeconds: number,
    headers: Record<string, string>,
  ): PresignedRequest {
    const moment = this.now();
    const stamp = moment
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
    const date = stamp.slice(0, 8);
    const signedNames = ['host', ...Object.keys(headers)].sort();
    const query: Record<string, string> = {
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${this.settings.accessKeyId}/${this.scope(date)}`,
      'X-Amz-Date': stamp,
      'X-Amz-Expires': String(expiresInSeconds),
      'X-Amz-SignedHeaders': signedNames.join(';'),
    };
    const canonicalQuery = Object.keys(query)
      .sort()
      .map((name) => `${encode(name)}=${encode(query[name] ?? '')}`)
      .join('&');
    const values: Record<string, string> = { host: this.host, ...headers };
    const canonicalHeaders = signedNames.map((name) => `${name}:${values[name] ?? ''}\n`).join('');
    const canonicalRequest = [
      method,
      this.canonicalPath(key),
      canonicalQuery,
      canonicalHeaders,
      signedNames.join(';'),
      'UNSIGNED-PAYLOAD',
    ].join('\n');
    const toSign = ['AWS4-HMAC-SHA256', stamp, this.scope(date), sha256(canonicalRequest)].join(
      '\n',
    );
    const signature = createHmac('sha256', this.signingKey(date)).update(toSign).digest('hex');
    return {
      method,
      url: `https://${this.host}${this.canonicalPath(key)}?${canonicalQuery}&X-Amz-Signature=${signature}`,
      headers,
      expiresAt: new Date(moment.getTime() + expiresInSeconds * 1000),
    };
  }

  /** Assinatura por cabeçalho (chamadas feitas pela própria API). */
  private signed(
    method: 'GET' | 'HEAD' | 'PUT' | 'DELETE',
    key: string,
    body?: Buffer,
    extra: Record<string, string> = {},
  ): Promise<Response> {
    assertStorageKey(key);
    const stamp = this.now()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
    const date = stamp.slice(0, 8);
    const payloadHash = sha256(body ?? '');
    const headers: Record<string, string> = {
      host: this.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': stamp,
      ...extra,
    };
    const names = Object.keys(headers).sort();
    const canonicalRequest = [
      method,
      this.canonicalPath(key),
      '',
      names.map((name) => `${name}:${headers[name] ?? ''}\n`).join(''),
      names.join(';'),
      payloadHash,
    ].join('\n');
    const toSign = ['AWS4-HMAC-SHA256', stamp, this.scope(date), sha256(canonicalRequest)].join(
      '\n',
    );
    const signature = createHmac('sha256', this.signingKey(date)).update(toSign).digest('hex');
    const authorization = `AWS4-HMAC-SHA256 Credential=${this.settings.accessKeyId}/${this.scope(date)}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
    // O `host` é posto pelo próprio fetch.
    const send = Object.fromEntries(Object.entries(headers).filter(([name]) => name !== 'host'));
    return this.request(`https://${this.host}${this.canonicalPath(key)}`, {
      method,
      headers: { ...send, authorization },
      ...(body ? { body: new Uint8Array(body) } : {}),
    });
  }
}
