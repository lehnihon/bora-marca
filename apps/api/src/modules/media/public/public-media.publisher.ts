import { Inject, Injectable, Logger } from '@nestjs/common';

import { APP_CONFIG, type AppConfig } from '../../../config/env.js';
import { SubscriptionRepository } from '../../plans/subscription.repository.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../storage/object-storage.port.js';
import { CDN_PURGE, type CdnPurgePort } from './cdn-purge.port.js';
import { PublicMediaRepository } from './public-media.repository.js';

/**
 * Publica os derivados WebP do perfil de quem tem plano profissional vigente e os retira, com purge do CDN,
 * quando o plano acaba (FR-MEDIA, ADR 0008, `MEDIA-07`). Idempotente: pode rodar a cada evento e a cada varredura.
 * A decisão vem sempre do plano vigente por data, nunca do evento que chegou.
 */
@Injectable()
export class PublicMediaPublisher {
  private readonly logger = new Logger(PublicMediaPublisher.name);

  constructor(
    @Inject(PublicMediaRepository) private readonly repo: PublicMediaRepository,
    @Inject(SubscriptionRepository) private readonly subscriptions: SubscriptionRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(CDN_PURGE) private readonly cdn: CdnPurgePort,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Alinha os derivados públicos do negócio ao plano vigente. Devolve se há mídia pública depois. */
  async sync(businessId: string, now = new Date()): Promise<boolean> {
    const entitled = (await this.subscriptions.professionalAmong([businessId], now)).has(
      businessId,
    );
    return entitled ? this.publish(businessId) : this.revoke(businessId);
  }

  /** URL de CDN por chave privada, só para o que está publicado. Vazio sem CDN configurado. */
  async cdnUrls(businessId: string): Promise<ReadonlyMap<string, string>> {
    const base = this.config.cdnBaseUrl;
    if (!base) return new Map();
    const published = new Map(
      (await this.repo.publicVariants(businessId)).map((row) => [
        `${row.mediaId}:${row.variantKey}`,
        `${base}/${row.storageKey}`,
      ]),
    );
    return new Map(
      (await this.repo.privateVariants(businessId)).flatMap((row) => {
        const url = published.get(`${row.mediaId}:${row.variantKey}`);
        return url ? [[row.storageKey, url] as const] : [];
      }),
    );
  }

  private async publish(businessId: string): Promise<boolean> {
    const published = new Set(
      (await this.repo.publicVariants(businessId)).map((row) => `${row.mediaId}:${row.variantKey}`),
    );
    let any = published.size > 0;
    for (const variant of await this.repo.privateVariants(businessId)) {
      if (published.has(`${variant.mediaId}:${variant.variantKey}`)) continue;
      const key = `public/profiles/${businessId}/${variant.mediaId}/${variant.variantKey}.webp`;
      const bytes = await this.storage.read(variant.storageKey, variant.byteSize + 1);
      await this.storage.write(key, bytes, variant.mimeType);
      await this.repo.insertPublic(variant, key);
      any = true;
    }
    return any;
  }

  private async revoke(businessId: string): Promise<boolean> {
    const variants = await this.repo.publicVariants(businessId);
    if (variants.length === 0) return false;
    // Apaga o objeto antes da linha: se falhar no meio, a próxima rodada ainda enxerga o que falta retirar.
    for (const variant of variants) await this.storage.delete(variant.storageKey);
    await this.cdn.purge(variants.map((variant) => variant.storageKey));
    await this.repo.deletePublic(
      variants.map((variant) => variant.id),
      [...new Set(variants.map((variant) => variant.mediaId))],
    );
    this.logger.log(`public media revoked for business ${businessId}: ${String(variants.length)}`);
    return false;
  }

  /** Varredura de segurança: retira o que ficou público depois de o plano acabar sem evento processado. */
  async reconcile(now = new Date()): Promise<void> {
    for (const businessId of await this.repo.businessesWithPublic()) {
      await this.sync(businessId, now);
    }
  }
}
