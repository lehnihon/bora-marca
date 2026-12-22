import { Inject, Injectable } from '@nestjs/common';
import type { BusinessLogo } from '@bora-marca/contracts';

import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { MediaAssetsRepository } from '../../media/media-assets.repository.js';
import { PublicMediaPublisher } from '../../media/public/public-media.publisher.js';
import { MediaService } from '../../media/media.service.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../../media/storage/object-storage.port.js';
import { BusinessAccess } from '../management/business-access.js';
import { logoNotReady } from './business-media.errors.js';
import { BusinessMediaRepository } from './business-media.repository.js';

const URL_TTL_SECONDS = 900;

/** A única imagem de identidade do negócio: logo ou foto do profissional (FR-MEDIA-005/007). */
@Injectable()
export class BusinessLogoService {
  constructor(
    @Inject(BusinessMediaRepository) private readonly repo: BusinessMediaRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(MediaService) private readonly media: MediaService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(PublicMediaPublisher) private readonly publisher: PublicMediaPublisher,
  ) {}

  /** URLs por negócio, para as listas; quem não tem logo fica de fora. */
  async urls(
    businessIds: readonly string[],
    cdn: ReadonlyMap<string, string> = new Map(),
  ): Promise<ReadonlyMap<string, string>> {
    const rows = await this.repo.logoKeys(businessIds);
    return new Map(
      await Promise.all(
        rows.map(async ({ businessId, storageKey }) => {
          const published = cdn.get(storageKey);
          if (published) return [businessId, published] as const;
          const signed = await this.storage.createDownloadUrl({
            key: storageKey,
            expiresInSeconds: URL_TTL_SECONDS,
          });
          return [businessId, signed.url] as const;
        }),
      ),
    );
  }

  async get(actor: Actor, businessId: string): Promise<BusinessLogo> {
    await this.access.assertManages(actor, businessId);
    return { url: (await this.urls([businessId])).get(businessId) ?? null };
  }

  async set(actor: Actor, businessId: string, mediaId: string | null): Promise<BusinessLogo> {
    await this.access.assertManages(actor, businessId);
    if (mediaId) {
      const asset = await this.assets.findById(mediaId);
      if (
        !asset ||
        asset.businessId !== businessId ||
        asset.purpose !== 'business_logo' ||
        asset.status !== 'ready'
      ) {
        throw logoNotReady();
      }
    }
    const replaced = await this.repo.replaceLogo(businessId, mediaId);
    if (replaced) await this.media.discard(replaced);
    await this.publisher.sync(businessId);
    await this.audit.record({
      actorUserId: actor.userId,
      actorType: 'user',
      action: mediaId ? 'business_logo_set' : 'business_logo_removed',
      targetType: 'business',
      targetId: businessId,
    });
    return this.get(actor, businessId);
  }
}
