import { Inject, Injectable } from '@nestjs/common';
import type { BusinessGallery, BusinessGalleryRole } from '@bora-marca/contracts';

import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { MediaAssetsRepository } from '../../media/media-assets.repository.js';
import { PublicMediaPublisher } from '../../media/public/public-media.publisher.js';
import { MediaService } from '../../media/media.service.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../../media/storage/object-storage.port.js';
import { EntitlementService } from '../../plans/entitlement.service.js';
import { BusinessAccess } from '../management/business-access.js';
import { galleryItemNotFound, galleryLimit, logoNotReady } from './business-media.errors.js';
import { BusinessMediaRepository } from './business-media.repository.js';

const URL_TTL_SECONDS = 900;
const PURPOSE_BY_ROLE = { cover: 'business_cover', gallery: 'business_gallery' } as const;

/** Capa e galeria do perfil, dentro da cota de apresentação do plano (FR-MEDIA-005). */
@Injectable()
export class BusinessGalleryService {
  constructor(
    @Inject(BusinessMediaRepository) private readonly repo: BusinessMediaRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(MediaService) private readonly media: MediaService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(PublicMediaPublisher) private readonly publisher: PublicMediaPublisher,
  ) {}

  async get(actor: Actor, businessId: string): Promise<BusinessGallery> {
    await this.access.assertManages(actor, businessId);
    return this.snapshot(businessId);
  }

  /** Fotos para a página do negócio. Quem pode ver a página é decidido por quem a monta. */
  async forProfile(businessId: string, cdn: ReadonlyMap<string, string>) {
    const { items } = await this.snapshot(businessId, cdn);
    const cover = items.find((item) => item.role === 'cover');
    const gallery = items.filter((item) => item.role === 'gallery');
    return {
      cover: cover?.url ?? null,
      coverAlt: cover?.altText ?? null,
      gallery: gallery.map((item) => item.url),
      galleryAlts: gallery.map((item) => item.altText),
    };
  }

  async add(
    actor: Actor,
    businessId: string,
    mediaId: string,
    role: BusinessGalleryRole,
    altText?: string,
  ): Promise<BusinessGallery> {
    await this.access.assertManages(actor, businessId);
    const asset = await this.assets.findById(mediaId);
    if (
      !asset ||
      asset.businessId !== businessId ||
      asset.purpose !== PURPOSE_BY_ROLE[role] ||
      asset.status !== 'ready'
    ) {
      throw logoNotReady();
    }
    const limit = await this.entitlements.photoLimit(businessId);
    const result = await this.repo.add(businessId, mediaId, role, limit);
    if (!result.ok) throw galleryLimit(limit);
    if (result.replaced) await this.media.discard(result.replaced);
    if (altText) await this.assets.setAltText(mediaId, altText);
    await this.publisher.sync(businessId);
    await this.audit.record({
      actorUserId: actor.userId,
      actorType: 'user',
      action: 'business_gallery_added',
      targetType: 'business',
      targetId: businessId,
    });
    return this.snapshot(businessId);
  }

  async remove(actor: Actor, businessId: string, mediaId: string): Promise<BusinessGallery> {
    await this.access.assertManages(actor, businessId);
    if (!(await this.repo.remove(businessId, mediaId))) throw galleryItemNotFound();
    await this.media.discard(mediaId);
    await this.publisher.sync(businessId);
    await this.audit.record({
      actorUserId: actor.userId,
      actorType: 'user',
      action: 'business_gallery_removed',
      targetType: 'business',
      targetId: businessId,
    });
    return this.snapshot(businessId);
  }

  private async snapshot(
    businessId: string,
    cdn: ReadonlyMap<string, string> = new Map(),
  ): Promise<BusinessGallery> {
    const [rows, used, limit] = await Promise.all([
      this.repo.gallery(businessId),
      this.repo.used(businessId),
      this.entitlements.photoLimit(businessId),
    ]);
    const items = await Promise.all(
      rows.map(async (row) => ({
        mediaId: row.mediaId,
        role: row.role === 'cover' ? ('cover' as const) : ('gallery' as const),
        altText: row.altText,
        url:
          cdn.get(row.storageKey) ??
          (
            await this.storage.createDownloadUrl({
              key: row.storageKey,
              expiresInSeconds: URL_TTL_SECONDS,
            })
          ).url,
      })),
    );
    return { items, used, limit };
  }
}
