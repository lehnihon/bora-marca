/** Envia as ilustrações do seed pelo mesmo processamento de mídia do app (WebP, sem metadados). */
import { randomBytes, randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import sharp from 'sharp';

import type { AppConfig } from '../config/env.js';
import { BusinessMediaRepository } from '../modules/businesses/media/business-media.repository.js';
import { CatalogPhotosRepository } from '../modules/catalog/photos/catalog-photos.repository.js';
import { MediaAssetsRepository } from '../modules/media/media-assets.repository.js';
import { MediaProcessor } from '../modules/media/media-processor.js';
import { LocalObjectStorage } from '../modules/media/storage/local-object-storage.js';
import type { Database } from './client.js';
import { businesses, businessMedia, items } from './schema/index.js';
import { ART, type ArtName } from './seed-art.js';
import { SEED_BUSINESS_ART, SEED_FOOD } from './seed-data.js';
import { SHOWCASE_SLUG } from './seed-showcase.js';

/** Só completa o que está sem imagem. Com armazenamento remoto, não envia nada. */
export async function seedImages(db: Database, config: AppConfig, ownerUserId: string) {
  if (config.storage.driver === 'spaces') return;
  const storage = new LocalObjectStorage(
    config.storage.localDir,
    config.authSecret,
    config.publicUrl,
  );
  const assets = new MediaAssetsRepository(db);
  const processor = new MediaProcessor(assets, storage);
  const logos = new BusinessMediaRepository(db);
  const photos = new CatalogPhotosRepository(db);

  async function upload(
    art: ArtName,
    businessId: string,
    purpose: 'business_logo' | 'business_cover' | 'business_gallery' | 'item_photo',
    altText: string,
  ) {
    const id = randomUUID();
    const key = `private/uploads/${id}/${randomBytes(16).toString('hex')}`;
    await storage.write(key, await sharp(Buffer.from(ART[art])).png().toBuffer(), 'image/png');
    await assets.insertPending({
      id,
      ownerUserId,
      businessId,
      purpose,
      mediaKind: 'image',
      storageProvider: storage.provider,
      storageKey: key,
      altText,
      uploadExpiresAt: new Date(Date.now() + 600_000),
    });
    await assets.startProcessing(id);
    await processor.process(id);
    return id;
  }

  for (const [slug, art] of Object.entries(SEED_BUSINESS_ART)) {
    const [business] = await db
      .select({ id: businesses.id, name: businesses.name })
      .from(businesses)
      .where(eq(businesses.slug, slug));
    if (!business) continue;
    const [logo] = await db
      .select({ id: businessMedia.mediaId })
      .from(businessMedia)
      .where(and(eq(businessMedia.businessId, business.id), eq(businessMedia.role, 'logo')));
    if (logo) continue;
    const mediaId = await upload(
      art,
      business.id,
      'business_logo',
      `Ilustração de ${business.name}`,
    );
    await logos.replaceLogo(business.id, mediaId);
  }

  await showcaseImages();

  async function showcaseImages() {
    const [business] = await db
      .select({ id: businesses.id, name: businesses.name })
      .from(businesses)
      .where(eq(businesses.slug, SHOWCASE_SLUG));
    if (!business) return;
    const roles = await db
      .select({ role: businessMedia.role })
      .from(businessMedia)
      .where(eq(businessMedia.businessId, business.id));
    const has = (role: string) => roles.some((row) => row.role === role);
    if (!has('logo')) {
      const id = await upload(
        'tools',
        business.id,
        'business_logo',
        `Ilustração de ${business.name}`,
      );
      await logos.replaceLogo(business.id, id);
    }
    if (!has('cover')) {
      const id = await upload('pipes', business.id, 'business_cover', 'Ilustração de capa');
      await logos.add(business.id, id, 'cover', 30);
    }
    if (!has('gallery')) {
      for (const art of ['tools', 'pipes'] as const) {
        const id = await upload(art, business.id, 'business_gallery', 'Ilustração de trabalho');
        await logos.add(business.id, id, 'gallery', 30);
      }
    }
  }

  for (const seed of SEED_FOOD) {
    const rows = await db
      .select({ id: items.id, slug: items.slug, businessId: items.businessId })
      .from(items)
      .innerJoin(businesses, eq(businesses.id, items.businessId))
      .where(eq(businesses.slug, seed.slug));
    for (const item of seed.items) {
      const row = rows.find((found) => found.slug === item.slug);
      if (!row || (await photos.used(row.id)) > 0) continue;
      const mediaId = await upload(
        item.art,
        row.businessId,
        'item_photo',
        `Ilustração de ${item.name}`,
      );
      await photos.add(row.businessId, row.id, mediaId, 1);
    }
  }
}
