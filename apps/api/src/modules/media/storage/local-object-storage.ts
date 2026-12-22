import { createHmac, hkdfSync, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import {
  assertStorageKey,
  type ObjectStoragePort,
  ObjectTooLargeError,
  type PresignedRequest,
  type StoredObject,
} from './object-storage.port.js';

/** Prefixo HTTP do driver local, montado fora de `/api/v1` para simular um host de storage externo. */
export const LOCAL_STORAGE_PATH = '/local-storage';

export interface LocalStorageGrant {
  readonly op: 'put' | 'get';
  readonly key: string;
  readonly contentType?: string;
  readonly maxBytes?: number;
  /** Expiração em segundos desde a época (UTC). */
  readonly exp: number;
}

const base64url = (value: Buffer | string) => Buffer.from(value).toString('base64url');

/**
 * Storage em disco, usado em desenvolvimento (`.dev-storage/`, fora do Git) e no início da produção, em volume
 * persistente (ADR 0022). Emite URLs assinadas por HMAC servidas pela própria API em `/local-storage`, com o
 * mesmo contrato do Spaces: upload direto com `content-type` assinado, leitura por URL curta e nenhum acesso sem
 * token válido. API e worker precisam enxergar a mesma pasta.
 */
export class LocalObjectStorage implements ObjectStoragePort {
  readonly provider = 'local' as const;
  private readonly root: string;
  private readonly signingKey: Buffer;

  constructor(
    rootDir: string,
    /** Segredo da aplicação; a chave de assinatura é derivada com rótulo próprio (HKDF). */
    appSecret: string,
    private readonly publicBaseUrl: string,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.root = resolve(rootDir);
    this.signingKey = Buffer.from(
      hkdfSync('sha256', appSecret, 'bora-marca', 'local-object-storage/v1', 32),
    );
  }

  createUploadUrl(input: {
    key: string;
    contentType: string;
    maxBytes: number;
    expiresInSeconds: number;
  }): Promise<PresignedRequest> {
    assertStorageKey(input.key);
    const expiresAt = this.expiry(input.expiresInSeconds);
    const token = this.sign({
      op: 'put',
      key: input.key,
      contentType: input.contentType,
      maxBytes: input.maxBytes,
      exp: Math.floor(expiresAt.getTime() / 1000),
    });
    return Promise.resolve({
      method: 'PUT',
      url: `${this.publicBaseUrl}${LOCAL_STORAGE_PATH}/${token}`,
      headers: { 'content-type': input.contentType },
      expiresAt,
    });
  }

  createDownloadUrl(input: { key: string; expiresInSeconds: number }): Promise<PresignedRequest> {
    assertStorageKey(input.key);
    const expiresAt = this.expiry(input.expiresInSeconds);
    const token = this.sign({
      op: 'get',
      key: input.key,
      exp: Math.floor(expiresAt.getTime() / 1000),
    });
    return Promise.resolve({
      method: 'GET',
      url: `${this.publicBaseUrl}${LOCAL_STORAGE_PATH}/${token}`,
      headers: {},
      expiresAt,
    });
  }

  async head(key: string): Promise<StoredObject | null> {
    const path = this.pathOf(key);
    try {
      const info = await stat(path);
      return { byteSize: info.size, contentType: await this.readContentType(path) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }

  async read(key: string, maxBytes: number): Promise<Buffer> {
    const path = this.pathOf(key);
    const info = await stat(path);
    if (info.size > maxBytes) throw new ObjectTooLargeError('object exceeds maxBytes');
    return readFile(path);
  }

  async write(key: string, body: Buffer, contentType: string): Promise<void> {
    const path = this.pathOf(key);
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    await this.replace(`${path}.content-type`, contentType);
    await this.replace(path, body);
  }

  /** Grava ao lado e renomeia: queda no meio da escrita não deixa objeto truncado no lugar. */
  private async replace(path: string, body: Buffer | string): Promise<void> {
    const partial = `${path}.${randomUUID()}.partial`;
    try {
      await writeFile(partial, body, { mode: 0o600 });
      await rename(partial, path);
    } catch (error) {
      await rm(partial, { force: true });
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    const path = this.pathOf(key);
    await rm(path, { force: true });
    await rm(`${path}.content-type`, { force: true });
  }

  /** Valida o token de uma URL emitida por este driver; `null` se adulterado, expirado ou malformado. */
  verify(token: string): LocalStorageGrant | null {
    const [payload, signature] = token.split('.');
    if (!payload || !signature || token.split('.').length !== 2) return null;
    const expected = createHmac('sha256', this.signingKey).update(payload).digest();
    const given = Buffer.from(signature, 'base64url');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    let grant: LocalStorageGrant;
    try {
      grant = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as LocalStorageGrant;
    } catch {
      return null;
    }
    if (grant.exp * 1000 <= this.now().getTime()) return null;
    try {
      assertStorageKey(grant.key);
    } catch {
      return null;
    }
    return grant;
  }

  private sign(grant: LocalStorageGrant): string {
    const payload = base64url(JSON.stringify(grant));
    const signature = createHmac('sha256', this.signingKey).update(payload).digest();
    return `${payload}.${base64url(signature)}`;
  }

  private expiry(seconds: number): Date {
    return new Date(this.now().getTime() + seconds * 1000);
  }

  private pathOf(key: string): string {
    assertStorageKey(key);
    const path = resolve(join(this.root, key));
    if (!path.startsWith(`${this.root}/`)) throw new Error('invalid storage key');
    return path;
  }

  private async readContentType(path: string): Promise<string | null> {
    try {
      return (await readFile(`${path}.content-type`, 'utf8')) || null;
    } catch {
      return null;
    }
  }
}
