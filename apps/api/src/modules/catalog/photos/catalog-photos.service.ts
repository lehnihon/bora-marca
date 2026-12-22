import { Inject, Injectable } from '@nestjs/common';
import type { CatalogPhotos } from '@bora-marca/contracts';

import { conflict, fieldInvalid, notFound } from '../../../common/errors.js';
import type { Actor } from '../../authz/actor.js';
import { BusinessAccess } from '../../businesses/management/business-access.js';
import { MediaAssetsRepository } from '../../media/media-assets.repository.js';
import { MediaService } from '../../media/media.service.js';
import { PublicMediaPublisher } from '../../media/public/public-media.publisher.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../../media/storage/object-storage.port.js';
import { type CatalogKind, CatalogPhotosRepository } from './catalog-photos.repository.js';

/** Até 5 imagens por serviço ou produto (FR-MEDIA-005). */
export const CATALOG_PHOTO_LIMIT = 5;
const URL_TTL_SECONDS = 900;
const PURPOSE = { service: 'service_photo', product: 'product_photo' } as const;

@Injectable()
export class CatalogPhotosService {
  constructor(
    @Inject(CatalogPhotosRepository) private readonly repo: CatalogPhotosRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(MediaService) private readonly media: MediaService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(PublicMediaPublisher) private readonly publisher: PublicMediaPublisher,
  ) {}

  async list(
    actor: Actor,
    kind: CatalogKind,
    businessId: string,
    itemId: string,
  ): Promise<CatalogPhotos> {
    await this.assertItem(actor, kind, businessId, itemId);
    return this.snapshot(kind, itemId);
  }

  async add(
    actor: Actor,
    kind: CatalogKind,
    businessId: string,
    itemId: string,
    mediaId: string,
    altText?: string,
  ): Promise<CatalogPhotos> {
    await this.assertItem(actor, kind, businessId, itemId);
    const asset = await this.assets.findById(mediaId);
    // Mídia de outro negócio, de outra finalidade (logo, anexo, evidência) ou já em uso não vira foto do item.
    if (
      !asset ||
      asset.businessId !== businessId ||
      asset.purpose !== PURPOSE[kind] ||
      asset.status !== 'ready'
    ) {
      throw fieldInvalid(
        'mediaId',
        'media_not_ready',
        'A imagem não está pronta ou não serve para este item.',
      );
    }
    let added: boolean;
    try {
      added = await this.repo.add(kind, businessId, itemId, mediaId, CATALOG_PHOTO_LIMIT);
    } catch (error) {
      const code = (error as { cause?: { code?: unknown } }).cause?.code;
      if (code === '23505') {
        throw fieldInvalid('mediaId', 'media_in_use', 'Esta imagem já está em uso.');
      }
      throw error;
    }
    if (!added) {
      throw conflict(
        `Cada item aceita até ${String(CATALOG_PHOTO_LIMIT)} imagens. Remova uma para enviar outra.`,
      );
    }
    if (altText) await this.assets.setAltText(mediaId, altText);
    await this.publisher.sync(businessId);
    return this.snapshot(kind, itemId);
  }

  async remove(
    actor: Actor,
    kind: CatalogKind,
    businessId: string,
    itemId: string,
    mediaId: string,
  ): Promise<CatalogPhotos> {
    await this.assertItem(actor, kind, businessId, itemId);
    if (!(await this.repo.remove(kind, itemId, mediaId))) throw notFound();
    await this.media.discard(mediaId);
    await this.publisher.sync(businessId);
    return this.snapshot(kind, itemId);
  }

  /** Fotos por id de serviço ou produto, para a página do negócio. */
  async forProfile(
    businessId: string,
    cdn: ReadonlyMap<string, string>,
  ): Promise<ReadonlyMap<string, { urls: string[]; alts: (string | null)[] }>> {
    const rows = await this.repo.listByBusiness(businessId);
    const urls = await Promise.all(
      rows.map(async (row) => cdn.get(row.storageKey) ?? (await this.signedUrl(row.storageKey))),
    );
    const byItem = new Map<string, { urls: string[]; alts: (string | null)[] }>();
    rows.forEach((row, index) => {
      const itemId = row.serviceId ?? row.productId;
      const url = urls[index];
      if (!itemId || !url) return;
      const photos = byItem.get(itemId) ?? { urls: [], alts: [] };
      photos.urls.push(url);
      photos.alts.push(row.altText);
      byItem.set(itemId, photos);
    });
    return byItem;
  }

  private async signedUrl(key: string): Promise<string> {
    return (await this.storage.createDownloadUrl({ key, expiresInSeconds: URL_TTL_SECONDS })).url;
  }

  private async assertItem(actor: Actor, kind: CatalogKind, businessId: string, itemId: string) {
    await this.access.assertManages(actor, businessId);
    if (!(await this.repo.itemBelongs(kind, businessId, itemId))) throw notFound();
  }

  private async snapshot(kind: CatalogKind, itemId: string): Promise<CatalogPhotos> {
    const rows = await this.repo.list(kind, itemId);
    const items = await Promise.all(
      rows.map(async (row) => ({
        mediaId: row.mediaId,
        url: await this.signedUrl(row.storageKey),
        altText: row.altText,
      })),
    );
    return { items, used: await this.repo.used(kind, itemId), limit: CATALOG_PHOTO_LIMIT };
  }
}
