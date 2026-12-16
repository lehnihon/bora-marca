import { createHash } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { MEDIA_PURPOSE_LIMITS } from '@bora-marca/contracts';
import sharp, { type Metadata, type OutputInfo } from 'sharp';

import {
  MediaAssetsRepository,
  type MediaAssetRow,
  type ProcessedMaster,
  type ProcessedVariant,
} from './media-assets.repository.js';
import {
  IMAGE_VARIANTS,
  MASTER_MAX_SIDE,
  MAX_INPUT_PIXELS,
  MIN_IMAGE_SIDE,
} from './media.variants.js';
import {
  OBJECT_STORAGE,
  type ObjectStoragePort,
  ObjectTooLargeError,
} from './storage/object-storage.port.js';

/** Motivos de rejeição expostos ao cliente (`failureReason`): códigos estáveis, sem detalhe interno. */
export type MediaRejection =
  | 'object_missing'
  | 'too_large'
  | 'unsupported_format'
  | 'content_mismatch'
  | 'too_many_pixels'
  | 'too_small'
  | 'animated_not_supported'
  | 'corrupt_file';

class Rejected extends Error {
  constructor(readonly reason: MediaRejection) {
    super(reason);
  }
}

const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');

const FORMAT_BY_CONTENT_TYPE: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const WEBP = { quality: 82, effort: 4 } as const;

/**
 * Processamento server-side (FR-MEDIA-004, ADR 0008): o binário enviado não é confiável até aqui. Valida o
 * conteúdo real contra o `content-type` assinado, limita pixels antes de decodificar, aplica a orientação, remove
 * todo metadado (EXIF/GPS/XMP/ICC fora do sRGB) e gera master e variantes WebP sem upscale. Idempotente: só age
 * em mídia `processing`, e regravar as mesmas chaves não duplica nada.
 */
@Injectable()
export class MediaProcessor {
  private readonly logger = new Logger('MediaProcessor');

  constructor(
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
  ) {}

  async process(mediaId: string): Promise<void> {
    const asset = await this.assets.findById(mediaId);
    if (!asset || asset.status !== 'processing') return;
    try {
      const { master, variants } = await this.build(asset);
      const marked = await this.assets.markReady(asset.id, master, variants);
      if (marked) await this.storage.delete(asset.storageKey);
    } catch (error) {
      if (error instanceof Rejected) {
        await this.assets.markUnusable(asset.id, 'rejected', error.reason);
        await this.storage.delete(asset.storageKey);
        return;
      }
      // Falha de infraestrutura: o upload fica para diagnóstico/reprocessamento; o log não leva conteúdo.
      this.logger.error(
        `media ${asset.id} failed: ${error instanceof Error ? error.name : 'unknown error'}`,
      );
      await this.assets.markUnusable(asset.id, 'failed', 'processing_error');
    }
  }

  private async build(
    asset: MediaAssetRow,
  ): Promise<{ master: ProcessedMaster; variants: ProcessedVariant[] }> {
    const head = await this.storage.head(asset.storageKey);
    if (!head) throw new Rejected('object_missing');
    const limits = MEDIA_PURPOSE_LIMITS[asset.purpose];
    let input: Buffer;
    try {
      input = await this.storage.read(asset.storageKey, limits.maxBytes);
    } catch (error) {
      if (error instanceof ObjectTooLargeError) throw new Rejected('too_large');
      throw error;
    }
    const declared = head.contentType ?? '';
    if (!(limits.contentTypes as readonly string[]).includes(declared)) {
      throw new Rejected('unsupported_format');
    }
    if (declared === 'application/pdf') return this.buildPdf(asset, input);
    return this.buildImage(asset, input, declared);
  }

  private async buildPdf(
    asset: MediaAssetRow,
    input: Buffer,
  ): Promise<{ master: ProcessedMaster; variants: ProcessedVariant[] }> {
    if (input.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Rejected('content_mismatch');
    const storageKey = `private/media/${asset.id}/master.pdf`;
    await this.storage.write(storageKey, input, 'application/pdf');
    return {
      master: {
        storageKey,
        mimeType: 'application/pdf',
        byteSize: input.length,
        width: null,
        height: null,
        checksumSha256: sha256(input),
      },
      variants: [],
    };
  }

  private async buildImage(
    asset: MediaAssetRow,
    input: Buffer,
    declared: string,
  ): Promise<{ master: ProcessedMaster; variants: ProcessedVariant[] }> {
    let meta: Metadata;
    try {
      // Só lê o cabeçalho: dimensões e formato real vêm antes de qualquer decodificação.
      meta = await sharp(input, { limitInputPixels: false }).metadata();
    } catch {
      throw new Rejected('corrupt_file');
    }
    const expectedFormat = FORMAT_BY_CONTENT_TYPE[declared];
    if (!Object.values(FORMAT_BY_CONTENT_TYPE).includes(meta.format)) {
      throw new Rejected('unsupported_format');
    }
    if (meta.format !== expectedFormat) throw new Rejected('content_mismatch');
    if ((meta.pages ?? 1) > 1) throw new Rejected('animated_not_supported');
    const { width, height } = meta;
    if (width * height > MAX_INPUT_PIXELS) throw new Rejected('too_many_pixels');
    if (Math.min(width, height) < MIN_IMAGE_SIDE) throw new Rejected('too_small');

    const decode = () =>
      sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' })
        // Orientação do EXIF aplicada aos pixels; sem `keepMetadata`, nenhum metadado sai no WebP.
        .autoOrient()
        .toColourspace('srgb');

    let masterOut: { data: Buffer; info: OutputInfo };
    try {
      masterOut = await decode()
        .resize({
          width: MASTER_MAX_SIDE,
          height: MASTER_MAX_SIDE,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp(WEBP)
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new Rejected('corrupt_file');
    }
    const masterKey = `private/media/${asset.id}/master.webp`;
    await this.storage.write(masterKey, masterOut.data, 'image/webp');

    const variants: ProcessedVariant[] = [];
    for (const spec of IMAGE_VARIANTS[asset.purpose]) {
      const out = await sharp(masterOut.data)
        .resize({
          width: spec.maxSide,
          height: spec.maxSide,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp(WEBP)
        .toBuffer({ resolveWithObject: true });
      const storageKey = `private/media/${asset.id}/${spec.key}.webp`;
      await this.storage.write(storageKey, out.data, 'image/webp');
      variants.push({
        variantKey: spec.key,
        format: 'webp',
        storageKey,
        mimeType: 'image/webp',
        width: out.info.width,
        height: out.info.height,
        byteSize: out.data.length,
        checksumSha256: sha256(out.data),
      });
    }

    return {
      master: {
        storageKey: masterKey,
        mimeType: 'image/webp',
        byteSize: masterOut.data.length,
        width: masterOut.info.width,
        height: masterOut.info.height,
        checksumSha256: sha256(masterOut.data),
      },
      variants,
    };
  }
}
