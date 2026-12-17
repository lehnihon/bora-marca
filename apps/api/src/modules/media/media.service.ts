import { randomBytes, randomUUID } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateMediaUploadRequest,
  MEDIA_PURPOSE_LIMITS,
  type MediaAsset,
  type MediaUploadIntent,
} from '@bora-marca/contracts';

import type { Actor } from '../authz/actor.js';
import {
  type MediaAssetRow,
  MediaAssetsRepository,
  type MediaVariantRow,
} from './media-assets.repository.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import { CDN_PURGE, type CdnPurgePort } from './public/cdn-purge.port.js';
import { MEDIA_CONTEXT_RESOLVERS, type MediaContextResolver } from './media-context.port.js';
import { MEDIA_PROCESSING_QUEUE, type MediaProcessingQueue } from './media-queue.port.js';
import {
  mediaNotFound,
  purposeUnavailable,
  tooManyPendingUploads,
  uploadExpired,
  uploadNotReceived,
} from './media.errors.js';
import {
  DOWNLOAD_URL_TTL_SECONDS,
  MAX_PENDING_UPLOADS_PER_USER,
  UPLOAD_URL_TTL_SECONDS,
} from './media.variants.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from './storage/object-storage.port.js';

/**
 * Casos de uso de mídia (ADR 0008): intenção de upload direto, confirmação (`complete`) que enfileira o
 * processamento, leitura por URL assinada curta e expiração de uploads abandonados. Autorização por contexto
 * vem dos resolvedores registrados pelas tasks donas de cada contexto.
 */
@Injectable()
export class MediaService {
  constructor(
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(MEDIA_PROCESSING_QUEUE) private readonly queue: MediaProcessingQueue,
    @Inject(MEDIA_CONTEXT_RESOLVERS) private readonly resolvers: readonly MediaContextResolver[],
    @Inject(CDN_PURGE) private readonly cdn: CdnPurgePort,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async createUpload(actor: Actor, input: CreateMediaUploadRequest): Promise<MediaUploadIntent> {
    const resolver = this.resolverFor(input.purpose);
    if (!resolver) throw purposeUnavailable();
    const context = await resolver.authorizeUpload(actor, input.purpose, input.contextId);
    if ((await this.assets.countPendingByOwner(actor.userId)) >= MAX_PENDING_UPLOADS_PER_USER) {
      throw tooManyPendingUploads();
    }

    const id = randomUUID();
    // Chave imprevisível no prefixo de uploads brutos; o master normalizado vai para `private/media`.
    const storageKey = `private/uploads/${id}/${randomBytes(16).toString('hex')}`;
    const upload = await this.storage.createUploadUrl({
      key: storageKey,
      contentType: input.contentType,
      maxBytes: MEDIA_PURPOSE_LIMITS[input.purpose].maxBytes,
      expiresInSeconds: UPLOAD_URL_TTL_SECONDS,
    });
    const row = await this.assets.insertPending({
      id,
      ownerUserId: actor.userId,
      businessId: context.businessId,
      purpose: input.purpose,
      mediaKind: input.contentType === 'application/pdf' ? 'document' : 'image',
      storageProvider: this.storage.provider,
      storageKey,
      altText: input.altText ?? null,
      uploadExpiresAt: upload.expiresAt,
    });
    return {
      media: await this.toDto(row),
      upload: {
        method: 'PUT',
        url: upload.url,
        headers: { ...upload.headers },
        expiresAt: upload.expiresAt.toISOString(),
      },
    };
  }

  /** Confirma o upload: valida que o objeto chegou e enfileira o processamento. Repetir é seguro. */
  async complete(actor: Actor, mediaId: string, now = new Date()): Promise<MediaAsset> {
    const asset = await this.assets.findById(mediaId);
    if (!asset || asset.ownerUserId !== actor.userId || asset.status === 'deleted') {
      throw mediaNotFound();
    }
    if (asset.status === 'pending_upload') {
      const object = await this.storage.head(asset.storageKey);
      if (!object) {
        if (asset.uploadExpiresAt <= now) throw uploadExpired();
        throw uploadNotReceived();
      }
      if (object.byteSize > MEDIA_PURPOSE_LIMITS[asset.purpose].maxBytes) {
        await this.assets.markUnusable(asset.id, 'rejected', 'too_large');
        await this.storage.delete(asset.storageKey);
      } else if (await this.assets.startProcessing(asset.id)) {
        await this.queue.enqueue(asset.id);
      }
    }
    const current = await this.assets.findById(mediaId);
    if (!current) throw mediaNotFound();
    return this.toDto(current);
  }

  async get(actor: Actor, mediaId: string): Promise<MediaAsset> {
    const asset = await this.assets.findById(mediaId);
    if (!asset || asset.status === 'deleted' || !(await this.canView(actor, asset))) {
      throw mediaNotFound();
    }
    // Evidência de vínculo é dado sensível: cada acesso de quem revisa deixa rastro, sem guardar a URL.
    if (asset.purpose === 'claim_evidence' && asset.ownerUserId !== actor.userId) {
      await this.audit.record({
        actorUserId: actor.userId,
        actorType: 'admin',
        action: 'claim_evidence_viewed',
        targetType: 'media_asset',
        targetId: asset.id,
      });
    }
    return this.toDto(asset);
  }

  /** Lifecycle de uploads abandonados (FR-MEDIA-008): apaga o objeto bruto e marca a mídia como excluída. */
  async expirePendingUploads(now = new Date(), limit = 100): Promise<number> {
    let expired = 0;
    for (const asset of await this.assets.findExpiredPending(now, limit)) {
      if (await this.assets.markDeletedIfPending(asset.id)) {
        await this.storage.delete(asset.storageKey);
        expired += 1;
      }
    }
    return expired;
  }

  /** Exclusão de mídia já resolvida: apaga os objetos e marca a linha (FR-MEDIA-008). Repetir é seguro. */
  async discard(mediaId: string): Promise<void> {
    const asset = await this.assets.findById(mediaId);
    if (!asset || asset.status === 'deleted') return;
    const variants = await this.assets.listVariants(mediaId);
    await this.assets.markDeleted(mediaId);
    for (const key of [asset.storageKey, ...variants.map((variant) => variant.storageKey)]) {
      await this.storage.delete(key);
    }
    const published = variants
      .filter((variant) => variant.storageScope === 'public')
      .map((variant) => variant.storageKey);
    if (published.length > 0) await this.cdn.purge(published);
  }

  private resolverFor(purpose: MediaAssetRow['purpose']): MediaContextResolver | undefined {
    return this.resolvers.find((resolver) => resolver.purposes.includes(purpose));
  }

  private async canView(actor: Actor, asset: MediaAssetRow): Promise<boolean> {
    if (asset.ownerUserId === actor.userId) return true;
    const resolver = this.resolverFor(asset.purpose);
    return resolver ? resolver.canView(actor, asset) : false;
  }

  private async toDto(asset: MediaAssetRow): Promise<MediaAsset> {
    const variants =
      asset.status === 'ready'
        ? await this.signVariants(
            (await this.assets.listVariants(asset.id)).filter(
              (variant) => variant.storageScope === 'private',
            ),
          )
        : [];
    return {
      id: asset.id,
      purpose: asset.purpose,
      mediaKind: asset.mediaKind,
      status: asset.status,
      mimeType: asset.status === 'ready' ? asset.mimeType : null,
      byteSize: asset.status === 'ready' ? asset.byteSize : null,
      width: asset.status === 'ready' ? asset.width : null,
      height: asset.status === 'ready' ? asset.height : null,
      altText: asset.altText,
      failureReason: asset.failureReason,
      createdAt: asset.createdAt.toISOString(),
      processedAt: asset.processedAt?.toISOString() ?? null,
      variants,
      document:
        asset.status === 'ready' && asset.mediaKind === 'document'
          ? await this.signDocument(asset.storageKey)
          : null,
    };
  }

  private async signDocument(key: string): Promise<NonNullable<MediaAsset['document']>> {
    const signed = await this.storage.createDownloadUrl({
      key,
      expiresInSeconds: DOWNLOAD_URL_TTL_SECONDS,
    });
    return { url: signed.url, urlExpiresAt: signed.expiresAt.toISOString() };
  }

  private async signVariants(rows: readonly MediaVariantRow[]): Promise<MediaAsset['variants']> {
    return Promise.all(
      rows.map(async (row) => {
        const signed = await this.storage.createDownloadUrl({
          key: row.storageKey,
          expiresInSeconds: DOWNLOAD_URL_TTL_SECONDS,
        });
        return {
          key: row.variantKey,
          mimeType: row.mimeType,
          width: row.width,
          height: row.height,
          byteSize: row.byteSize,
          url: signed.url,
          urlExpiresAt: signed.expiresAt.toISOString(),
        };
      }),
    );
  }
}
