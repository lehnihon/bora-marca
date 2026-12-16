import { randomUUID } from 'node:crypto';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { crc32, deflateSync } from 'node:zlib';

import type { MediaAsset, MediaPurpose, MediaUploadIntent } from '@bora-marca/contracts';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { forbidden } from '../src/common/errors.js';
import { mediaAssets } from '../src/database/schema/index.js';
import type { Actor } from '../src/modules/authz/actor.js';
import type { MediaContextResolver } from '../src/modules/media/media-context.port.js';
import {
  type InlineMediaProcessingQueue,
  MEDIA_PROCESSING_QUEUE,
} from '../src/modules/media/media-queue.port.js';
import { MediaService } from '../src/modules/media/media.service.js';
import {
  OBJECT_STORAGE,
  type ObjectStoragePort,
} from '../src/modules/media/storage/object-storage.port.js';
import {
  type Agent,
  createBusiness,
  signUpVerified,
  startTestApp,
  type TestApp,
} from './helpers.js';

/** Contexto que o resolvedor falso nega, como um negócio de que o usuário não é membro. */
const DENIED_CONTEXT = '00000000-0000-4000-8000-000000000000';
/** Quem o resolvedor falso deixa ver mídia alheia (ex.: outro membro do negócio). */
const sharedViewers = new Set<string>();

/** Resolvedor de teste: as tasks donas de negócio/solicitação/claim registram os reais. */
const fakeResolver: MediaContextResolver = {
  purposes: ['business_logo', 'business_gallery', 'request_attachment', 'claim_evidence'],
  authorizeUpload: (_actor: Actor, purpose: MediaPurpose, contextId: string) => {
    if (contextId === DENIED_CONTEXT) return Promise.reject(forbidden());
    return Promise.resolve({ businessId: purpose.startsWith('business_') ? businessId : null });
  },
  canView: (actor: Actor) => Promise.resolve(sharedViewers.has(actor.userId)),
};

let t: TestApp;
let businessId: string;
let owner: { agent: Agent; userId: string };
let stranger: { agent: Agent; userId: string };

beforeAll(async () => {
  t = await startTestApp({}, { mediaContextResolvers: [fakeResolver] });
  businessId = await createBusiness(t.db);
  owner = await signUpVerified(t);
  stranger = await signUpVerified(t);
});
afterAll(async () => {
  await t.close();
});

const intentOf = (res: request.Response) => (res.body as { data: MediaUploadIntent }).data;
const assetOf = (res: request.Response) => (res.body as { data: MediaAsset }).data;
const drain = () => t.app.get<InlineMediaProcessingQueue>(MEDIA_PROCESSING_QUEUE).drain();
/** URL do driver local → caminho na própria API (o "host de storage" do desenvolvimento). */
const pathOf = (url: string) => new URL(url).pathname;
const storageClient = () => request(t.app.getHttpServer());

async function intent(
  agent: Agent,
  body: Partial<{
    purpose: MediaPurpose;
    contextId: string;
    contentType: string;
    byteSize: number;
    altText: string;
  }>,
) {
  return agent.post('/api/v1/media/uploads').send({
    purpose: 'business_gallery',
    contextId: randomUUID(),
    contentType: 'image/jpeg',
    byteSize: 1000,
    ...body,
  });
}

/** Intenção → PUT direto na URL assinada → complete → processamento. Devolve o estado final. */
async function uploadAndProcess(
  bytes: Buffer,
  options: { purpose?: MediaPurpose; contentType?: string } = {},
): Promise<MediaAsset> {
  const contentType = options.contentType ?? 'image/jpeg';
  const created = await intent(owner.agent, {
    purpose: options.purpose ?? 'business_gallery',
    contentType,
    byteSize: bytes.length,
  });
  expect(created.status).toBe(201);
  const { media, upload } = intentOf(created);
  const put = await storageClient().put(pathOf(upload.url)).set(upload.headers).send(bytes);
  expect(put.status).toBe(200);
  const completed = await owner.agent.post(`/api/v1/media/${media.id}/complete`);
  expect(completed.status).toBe(200);
  await drain();
  const res = await owner.agent.get(`/api/v1/media/${media.id}`);
  expect(res.status).toBe(200);
  return assetOf(res);
}

/**
 * PUT que só declara `content-length` acima do limite e espera a resposta sem enviar o corpo: o servidor recusa
 * antes de receber os bytes (enviar 10 MB e ser cortado no meio daria EPIPE no cliente, não um status).
 */
async function declaredTooBig(path: string, contentType: string): Promise<number> {
  const server: http.Server = t.app.getHttpServer();
  if (!server.listening) await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  return new Promise((resolve, reject) => {
    const req = http.request({
      port,
      path,
      method: 'PUT',
      headers: { 'content-type': contentType, 'content-length': String(10 * 1024 * 1024 + 1) },
    });
    req.on('response', (res) => {
      res.resume();
      resolve(res.statusCode ?? 0);
      req.destroy();
    });
    req.on('error', reject);
    req.flushHeaders();
  });
}

const jpeg = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#2f6fdb' } })
    .jpeg()
    .toBuffer();

/** PNG com cabeçalho de 20000×20000 e corpo mínimo: decompression bomb que só o cabeçalho denuncia. */
function bombPng(): Buffer {
  const chunk = (type: string, body: Buffer) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(body.length);
    const typed = Buffer.concat([Buffer.from(type, 'latin1'), body]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(typed));
    return Buffer.concat([head, typed, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(20000, 0);
  ihdr.writeUInt32BE(20000, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.alloc(64))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('intenção de upload', () => {
  it('devolve URL pré-assinada curta, com content-type assinado, e a mídia em pending_upload', async () => {
    const res = await intent(owner.agent, { altText: 'Fachada do salão' });
    expect(res.status).toBe(201);
    const { media, upload } = intentOf(res);
    expect(media).toMatchObject({
      status: 'pending_upload',
      purpose: 'business_gallery',
      mediaKind: 'image',
      altText: 'Fachada do salão',
      variants: [],
      document: null,
    });
    expect(upload.method).toBe('PUT');
    expect(upload.headers).toEqual({ 'content-type': 'image/jpeg' });
    const ttl = new Date(upload.expiresAt).getTime() - Date.now();
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(15 * 60 * 1000);
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, media.id));
    // Chave imprevisível no prefixo privado de uploads brutos; a URL não revela a chave.
    expect(row?.storageKey).toMatch(/^private\/uploads\/[0-9a-f-]{36}\/[0-9a-f]{32}$/);
    expect(upload.url).not.toContain(row?.storageKey ?? '');
  });

  it('finalidade sem resolvedor registrado responde indisponível (422)', async () => {
    const res = await intent(owner.agent, { purpose: 'service_photo' });
    expect(res.status).toBe(422);
    expect((res.body as { error: { fieldErrors: unknown[] } }).error.fieldErrors).toEqual([
      expect.objectContaining({ path: 'purpose', code: 'purpose_unavailable' }),
    ]);
  });

  it('recusa formato, tamanho e PDF fora da finalidade antes de emitir URL', async () => {
    expect((await intent(owner.agent, { contentType: 'image/svg+xml' })).status).toBe(422);
    expect((await intent(owner.agent, { contentType: 'image/gif' })).status).toBe(422);
    expect((await intent(owner.agent, { byteSize: 10 * 1024 * 1024 + 1 })).status).toBe(422);
    expect(
      (await intent(owner.agent, { purpose: 'request_attachment', byteSize: 5 * 1024 * 1024 + 1 }))
        .status,
    ).toBe(422);
    expect((await intent(owner.agent, { contentType: 'application/pdf' })).status).toBe(422);
  });

  it('o resolvedor do contexto decide a autorização (403) e sem sessão é 401', async () => {
    expect((await intent(owner.agent, { contextId: DENIED_CONTEXT })).status).toBe(403);
    const anonymous = await request(t.app.getHttpServer())
      .post('/api/v1/media/uploads')
      .set('Origin', 'http://localhost:3001')
      .send({
        purpose: 'business_gallery',
        contextId: randomUUID(),
        contentType: 'image/jpeg',
        byteSize: 10,
      });
    expect(anonymous.status).toBe(401);
  });
});

describe('URL assinada do driver local', () => {
  it('só aceita o content-type assinado, o tamanho máximo e o token íntegro', async () => {
    const { upload } = intentOf(await intent(owner.agent, {}));
    const path = pathOf(upload.url);
    expect(
      (await storageClient().put(path).set('content-type', 'image/png').send(Buffer.from('x')))
        .status,
    ).toBe(403);
    expect(await declaredTooBig(path, upload.headers['content-type'] ?? '')).toBe(413);
    // O último caractere de um base64url tem bits sem uso; o penúltimo sempre muda a assinatura.
    const tampered = path.replace(/.(?=.$)/, (c) => (c === 'A' ? 'B' : 'A'));
    expect(
      (await storageClient().put(tampered).set(upload.headers).send(Buffer.from('x'))).status,
    ).toBe(403);
    // URL de upload não serve para leitura.
    expect((await storageClient().get(path)).status).toBe(403);
  });
});

describe('processamento (Sharp)', () => {
  it('remove EXIF/GPS, aplica a orientação e gera WebP sem upscale', async () => {
    const original = await sharp({
      create: { width: 300, height: 200, channels: 3, background: '#c33' },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExifMerge({
        IFD0: { Copyright: 'teste', Artist: 'camera' },
        IFD3: {
          GPSLatitudeRef: 'S',
          GPSLatitude: '22/1 35/1 0/1',
          GPSLongitudeRef: 'W',
          GPSLongitude: '46/1 31/1 0/1',
        },
      })
      .toBuffer();
    const before = await sharp(original).metadata();
    expect(before.exif).toBeDefined();
    expect(before.orientation).toBe(6);

    const media = await uploadAndProcess(original);
    expect(media.status).toBe('ready');
    expect(media.mimeType).toBe('image/webp');
    // Orientação 6 = girar 90°: 300×200 vira 200×300.
    expect([media.width, media.height]).toEqual([200, 300]);
    expect(media.variants.map((variant) => variant.key)).toEqual([
      'thumb_160',
      'card_480',
      'detail_960',
    ]);

    for (const variant of media.variants) {
      const res = await storageClient().get(pathOf(variant.url)).buffer(true);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toBe('image/webp');
      expect(res.headers['cache-control']).toBe('private, no-store');
      const meta = await sharp(res.body as Buffer).metadata();
      expect(meta.format).toBe('webp');
      expect(meta.exif).toBeUndefined();
      expect(meta.xmp).toBeUndefined();
      expect(meta.orientation).toBeUndefined();
      // Sem upscale: nenhuma variante passa do original (200×300).
      expect(Math.max(meta.width, meta.height)).toBeLessThanOrEqual(
        Math.min(300, Number(variant.key.split('_')[1])),
      );
      expect([meta.width, meta.height]).toEqual([variant.width, variant.height]);
    }
    // O upload bruto (com EXIF) foi apagado depois do processamento.
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, media.id));
    const storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
    expect(row?.storageKey).toBe(`private/media/${media.id}/master.webp`);
    expect(row?.checksumSha256).toMatch(/^[0-9a-f]{64}$/);
    const master = await storage.read(row?.storageKey ?? '', 10 * 1024 * 1024);
    expect((await sharp(master).metadata()).exif).toBeUndefined();
  });

  it('gera as três variantes de logo', async () => {
    const media = await uploadAndProcess(await jpeg(500, 500), { purpose: 'business_logo' });
    expect(media.variants.map((variant) => [variant.key, variant.width])).toEqual([
      ['logo_96', 96],
      ['logo_192', 192],
      ['logo_384', 384],
    ]);
  });

  it('rejeita MIME falso, arquivo que não é imagem, imagem pequena e decompression bomb', async () => {
    const png = await uploadAndProcess(await jpeg(200, 200), { contentType: 'image/png' });
    expect(png).toMatchObject({
      status: 'rejected',
      failureReason: 'content_mismatch',
      variants: [],
    });

    const text = await uploadAndProcess(Buffer.from('não sou uma imagem'.repeat(10)));
    expect(text.status).toBe('rejected');
    expect(['corrupt_file', 'unsupported_format']).toContain(text.failureReason);

    const small = await uploadAndProcess(await jpeg(32, 32));
    expect(small).toMatchObject({ status: 'rejected', failureReason: 'too_small' });

    const bomb = await uploadAndProcess(bombPng(), { contentType: 'image/png' });
    expect(bomb).toMatchObject({ status: 'rejected', failureReason: 'too_many_pixels' });
  });

  it('valida PDF de evidência pelos magic bytes e serve por URL assinada', async () => {
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n', 'latin1');
    const media = await uploadAndProcess(pdf, {
      purpose: 'claim_evidence',
      contentType: 'application/pdf',
    });
    expect(media).toMatchObject({
      status: 'ready',
      mediaKind: 'document',
      mimeType: 'application/pdf',
      variants: [],
    });
    const res = await storageClient()
      .get(pathOf(media.document?.url ?? ''))
      .buffer(true);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');

    const fake = await uploadAndProcess(Buffer.from('<html>pdf falso</html>'), {
      purpose: 'claim_evidence',
      contentType: 'application/pdf',
    });
    expect(fake).toMatchObject({ status: 'rejected', failureReason: 'content_mismatch' });
  });
});

describe('complete', () => {
  it('antes do upload responde 409 e repetir depois é seguro (sem variantes duplicadas)', async () => {
    const bytes = await jpeg(400, 300);
    const { media, upload } = intentOf(await intent(owner.agent, { byteSize: bytes.length }));
    expect((await owner.agent.post(`/api/v1/media/${media.id}/complete`)).status).toBe(409);
    await storageClient().put(pathOf(upload.url)).set(upload.headers).send(bytes);
    const [first, second] = await Promise.all([
      owner.agent.post(`/api/v1/media/${media.id}/complete`),
      owner.agent.post(`/api/v1/media/${media.id}/complete`),
    ]);
    expect([first.status, second.status]).toEqual([200, 200]);
    await drain();
    await owner.agent.post(`/api/v1/media/${media.id}/complete`);
    await drain();
    const final = assetOf(await owner.agent.get(`/api/v1/media/${media.id}`));
    expect(final.status).toBe('ready');
    expect(final.variants).toHaveLength(3);
  });
});

describe('acesso', () => {
  it('outra pessoa não vê nem conclui a mídia (404); o contexto pode liberar leitura', async () => {
    const media = await uploadAndProcess(await jpeg(200, 200));
    expect((await stranger.agent.get(`/api/v1/media/${media.id}`)).status).toBe(404);
    expect((await stranger.agent.post(`/api/v1/media/${media.id}/complete`)).status).toBe(404);
    sharedViewers.add(stranger.userId);
    try {
      const shared = await stranger.agent.get(`/api/v1/media/${media.id}`);
      expect(shared.status).toBe(200);
      expect(assetOf(shared).variants).toHaveLength(3);
    } finally {
      sharedViewers.delete(stranger.userId);
    }
  });

  it('nenhum token de URL assinada aparece nos logs', () => {
    expect(t.logger.lines.join('\n')).not.toContain('/local-storage/');
  });
});

describe('lifecycle', () => {
  it('upload abandonado expira: objeto bruto apagado e mídia excluída', async () => {
    const bytes = await jpeg(200, 200);
    const { media, upload } = intentOf(await intent(owner.agent, { byteSize: bytes.length }));
    await storageClient().put(pathOf(upload.url)).set(upload.headers).send(bytes);
    const [row] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, media.id));
    const storage = t.app.get<ObjectStoragePort>(OBJECT_STORAGE);
    expect(await storage.head(row?.storageKey ?? '')).not.toBeNull();

    const later = new Date(Date.now() + 16 * 60 * 1000);
    expect(await t.app.get(MediaService).expirePendingUploads(later)).toBeGreaterThanOrEqual(1);
    const [after] = await t.db.select().from(mediaAssets).where(eq(mediaAssets.id, media.id));
    expect(after?.status).toBe('deleted');
    expect(after?.deletedAt).not.toBeNull();
    expect(await storage.head(row?.storageKey ?? '')).toBeNull();
    expect((await owner.agent.get(`/api/v1/media/${media.id}`)).status).toBe(404);
  });
});
