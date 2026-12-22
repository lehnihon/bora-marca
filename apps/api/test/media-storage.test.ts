import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import { loadConfig } from '../src/config/env.js';
import {
  LOCAL_STORAGE_PATH,
  LocalObjectStorage,
} from '../src/modules/media/storage/local-object-storage.js';
import { ObjectTooLargeError } from '../src/modules/media/storage/object-storage.port.js';

const SECRET = 'segredo_de_teste_com_tamanho_suficiente_0123456789';
let dir: string;
let clock: Date;
let storage: LocalObjectStorage;

const tokenOf = (url: string) => new URL(url).pathname.slice(LOCAL_STORAGE_PATH.length + 1);

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'bora-storage-'));
  clock = new Date('2026-12-15T12:00:00Z');
  storage = new LocalObjectStorage(dir, SECRET, 'http://localhost:3000', () => clock);
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('LocalObjectStorage', () => {
  it('assina o grant: expira, não aceita outra chave de assinatura nem token alterado', async () => {
    const upload = await storage.createUploadUrl({
      key: 'private/uploads/abc/def',
      contentType: 'image/png',
      maxBytes: 100,
      expiresInSeconds: 60,
    });
    const token = tokenOf(upload.url);
    expect(storage.verify(token)).toMatchObject({
      op: 'put',
      key: 'private/uploads/abc/def',
      contentType: 'image/png',
      maxBytes: 100,
    });

    const [payload = '', signature = ''] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ op: 'put', key: 'private/media/outra/master.webp', exp: 9_999_999_999 }),
    ).toString('base64url');
    expect(storage.verify(`${forged}.${signature}`)).toBeNull();
    expect(storage.verify(`${payload}.${signature.slice(0, -2)}xx`)).toBeNull();
    expect(storage.verify('lixo')).toBeNull();

    const otherSecret = new LocalObjectStorage(
      dir,
      `${SECRET}_outro`,
      'http://localhost:3000',
      () => clock,
    );
    expect(otherSecret.verify(token)).toBeNull();

    clock = new Date(clock.getTime() + 61_000);
    expect(storage.verify(token)).toBeNull();
  });

  it('recusa chaves fora dos prefixos, com maiúsculas ou com `..`', async () => {
    for (const key of [
      '../etc/passwd',
      'private/uploads/../../fora',
      '/private/uploads/x',
      'private/outro/x',
      'private/uploads/X',
      'public/outros/x',
    ]) {
      await expect(storage.write(key, Buffer.from('x'), 'text/plain')).rejects.toThrow(
        /invalid storage key/,
      );
    }
  });

  it('grava com permissão restrita, lê com limite e apaga de forma idempotente', async () => {
    const key = 'private/media/abc/master.webp';
    await storage.write(key, Buffer.from('conteudo'), 'image/webp');
    expect(await storage.head(key)).toEqual({ byteSize: 8, contentType: 'image/webp' });
    expect(statSync(join(dir, key)).mode & 0o777).toBe(0o600);
    expect((await storage.read(key, 8)).toString()).toBe('conteudo');
    await expect(storage.read(key, 7)).rejects.toBeInstanceOf(ObjectTooLargeError);
    await storage.delete(key);
    await storage.delete(key);
    expect(await storage.head(key)).toBeNull();
  });
});

describe('configuração de storage', () => {
  const base = {
    DATABASE_URL: 'postgres://u:p@localhost:5432/db',
    BETTER_AUTH_SECRET: SECRET,
    API_PUBLIC_URL: 'https://api.exemplo.test',
    TRUSTED_ORIGINS: 'https://app.exemplo.test',
  };

  it('usa o driver local por padrão em desenvolvimento', () => {
    expect(loadConfig({ ...base, APP_ENV: 'development' }).storage).toEqual({
      driver: 'local',
      localDir: '.dev-storage',
    });
  });

  it('fora de development/test/ci o driver local exige caminho absoluto', () => {
    expect(() => loadConfig({ ...base, APP_ENV: 'staging' })).toThrow(/STORAGE_LOCAL_DIR/);
  });
});

describe('constraints de mídia no PostgreSQL', () => {
  let client: pg.Client;
  const userId = `media-${randomUUID()}`;
  const businessId = randomUUID();

  beforeAll(async () => {
    client = new pg.Client({ connectionString: inject('databaseUrl') });
    await client.connect();
    await client.query(
      `INSERT INTO "user" (id, name, email, email_verified, updated_at) VALUES ($1, 'Mídia', $2, true, now())`,
      [userId, `${userId}@exemplo.test`],
    );
    await client.query(
      `WITH city AS (
         INSERT INTO cities (name, slug) VALUES ($1::text, $1::text) RETURNING id
       )
       INSERT INTO businesses (id, city_id, name, slug) SELECT $2, id, 'Mídia', $1::text FROM city`,
      [`midia-${businessId}`, businessId],
    );
  });
  afterAll(async () => {
    await client.query(`DELETE FROM media_assets WHERE owner_user_id = $1`, [userId]);
    await client.query(`DELETE FROM "user" WHERE id = $1`, [userId]);
    await client.end();
  });

  const insert = (overrides: Record<string, unknown> = {}) => {
    const row: Record<string, unknown> = {
      owner_user_id: userId,
      business_id: businessId,
      purpose: 'business_gallery',
      media_kind: 'image',
      storage_provider: 'local',
      storage_key: `private/uploads/${randomUUID()}/obj`,
      upload_expires_at: new Date(),
      ...overrides,
    };
    const columns = Object.keys(row);
    return client.query(
      `INSERT INTO media_assets (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${String(i + 1)}`).join(', ')}) RETURNING id`,
      Object.values(row),
    );
  };

  it('aceita uma mídia pendente válida', async () => {
    expect((await insert()).rowCount).toBe(1);
  });

  it.each([
    ['media_assets_storage_key_check', { storage_key: 'public/profiles/x/master.webp' }],
    ['media_assets_storage_provider_check', { storage_provider: 's3' }],
    ['media_assets_kind_by_purpose_check', { media_kind: 'document' }],
    ['media_assets_business_required_check', { business_id: null }],
    [
      'media_assets_public_profile_check',
      { purpose: 'request_attachment', business_id: null, visibility: 'public_profile' },
    ],
    ['media_assets_ready_metadata_check', { status: 'ready' }],
    ['media_assets_checksum_check', { checksum_sha256: 'abc' }],
    ['media_assets_deleted_check', { status: 'deleted' }],
    ['media_assets_dimensions_check', { width: 0 }],
  ])('recusa %s', async (constraint, overrides) => {
    await expect(insert(overrides)).rejects.toThrow(new RegExp(constraint));
  });

  it('variante privada fica em private/media e é única por mídia/chave/escopo', async () => {
    const { rows } = await insert();
    const mediaId = (rows[0] as { id: string }).id;
    const variant = (key: string, storageKey: string) =>
      client.query(
        `INSERT INTO media_variants (media_id, variant_key, format, storage_key, storage_scope, mime_type, width, height, byte_size, checksum_sha256)
         VALUES ($1, $2, 'webp', $3, 'private', 'image/webp', 10, 10, 10, $4)`,
        [mediaId, key, storageKey, 'a'.repeat(64)],
      );
    await variant('card_480', `private/media/${mediaId}/card_480.webp`);
    await expect(variant('card_480', `private/media/${mediaId}/outra.webp`)).rejects.toThrow(
      /unique/,
    );
    await expect(variant('thumb_160', `public/profiles/${mediaId}/thumb.webp`)).rejects.toThrow(
      /media_variants_storage_key_check/,
    );
    await expect(variant('Card', `private/media/${mediaId}/c.webp`)).rejects.toThrow(
      /media_variants_variant_key_check/,
    );
  });
});
