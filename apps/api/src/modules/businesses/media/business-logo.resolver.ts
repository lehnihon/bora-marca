import { Inject, Injectable } from '@nestjs/common';
import type { MediaPurpose } from '@bora-marca/contracts';

import type { Actor } from '../../authz/actor.js';
import type { MediaAssetRow } from '../../media/media-assets.repository.js';
import type { MediaContextResolver, MediaUploadContext } from '../../media/media-context.port.js';
import { BusinessAccess } from '../management/business-access.js';

/** Logo, capa, galeria e fotos de serviço/produto: `contextId` é o negócio e só `owner`/`manager` envia. */
@Injectable()
export class BusinessLogoResolver implements MediaContextResolver {
  readonly purposes: readonly MediaPurpose[] = [
    'business_logo',
    'business_cover',
    'business_gallery',
    'service_photo',
    'product_photo',
  ];

  constructor(@Inject(BusinessAccess) private readonly access: BusinessAccess) {}

  async authorizeUpload(
    actor: Actor,
    _purpose: MediaPurpose,
    contextId: string,
  ): Promise<MediaUploadContext> {
    await this.access.assertManages(actor, contextId);
    return { businessId: contextId };
  }

  async canView(actor: Actor, asset: MediaAssetRow): Promise<boolean> {
    if (!asset.businessId) return false;
    return this.access.assertManages(actor, asset.businessId).then(
      () => true,
      () => false,
    );
  }
}
