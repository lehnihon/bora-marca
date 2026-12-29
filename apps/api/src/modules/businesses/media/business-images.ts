import { Inject, Injectable } from '@nestjs/common';

import { BusinessGalleryService } from './business-gallery.service.js';
import { BusinessLogoService } from './business-logo.service.js';

/** A imagem que representa o negócio num atendimento: logo ou, sem ela, a capa. */
@Injectable()
export class BusinessImages {
  constructor(
    @Inject(BusinessLogoService) private readonly logos: BusinessLogoService,
    @Inject(BusinessGalleryService) private readonly gallery: BusinessGalleryService,
  ) {}

  async urls(businessIds: readonly string[]): Promise<Map<string, string>> {
    const ids = [...new Set(businessIds)];
    const found = new Map<string, string>();
    if (ids.length === 0) return found;
    const none = new Map<string, string>();
    const logos = await this.logos.urls(ids, none);
    for (const id of ids) {
      const url = logos.get(id) ?? (await this.gallery.forProfile(id, none)).cover;
      if (url) found.set(id, url);
    }
    return found;
  }
}
