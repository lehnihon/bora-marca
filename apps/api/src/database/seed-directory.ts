/** Cidades, categorias e negócios sintéticos de desenvolvimento, com os bairros reais de Socorro. Idempotente por slug. */
import { and, eq, isNull } from 'drizzle-orm';

import { NeighborhoodsRepository } from '../modules/businesses/location/neighborhoods.repository.js';
import type { Database } from './client.js';
import { SOCORRO_NEIGHBORHOODS } from './data/socorro-neighborhoods.js';
import {
  businesses,
  businessCapabilities,
  businessLocations,
  businessMembers,
  businessQuoteCategories,
  businessSources,
  categories,
  cities,
} from './schema/index.js';
import {
  SEED_BUSINESSES,
  SEED_CATEGORIES,
  SEED_CITY,
  SEED_OTHER_BUSINESS,
  SEED_OTHER_CITY,
  SEED_PRODUCT_CATEGORIES,
  SEED_UNCLAIMED,
} from './seed-data.js';

export async function seedDirectory(db: Database, ownerUserId: string): Promise<void> {
  for (const city of [SEED_CITY, SEED_OTHER_CITY]) {
    await db
      .insert(cities)
      .values({ ...city, status: 'active', activatedAt: new Date() })
      .onConflictDoNothing();
  }
  const [city] = await db
    .select({ id: cities.id })
    .from(cities)
    .where(eq(cities.slug, SEED_CITY.slug));
  if (!city) throw new Error('seed city not created');
  await new NeighborhoodsRepository(db).upsertMany(city.id, SOCORRO_NEIGHBORHOODS);

  const categoryIds = new Map<string, string>();
  for (const { slug, name, parent } of SEED_CATEGORIES) {
    const where = and(
      eq(categories.kind, 'service'),
      eq(categories.slug, slug),
      isNull(categories.deletedAt),
    );
    let [row] = await db.select({ id: categories.id }).from(categories).where(where);
    if (!row) {
      [row] = await db
        .insert(categories)
        .values({
          kind: 'service',
          slug,
          name,
          parentId: parent ? (categoryIds.get(parent) ?? null) : null,
        })
        .returning({ id: categories.id });
    }
    if (!row) throw new Error(`seed category ${slug} not created`);
    categoryIds.set(slug, row.id);
  }

  for (const category of SEED_PRODUCT_CATEGORIES) {
    await db
      .insert(categories)
      .values({ ...category, kind: 'product' })
      .onConflictDoNothing();
  }

  for (const seed of SEED_BUSINESSES) {
    const neighborhood = SOCORRO_NEIGHBORHOODS.find((item) => item.slug === seed.neighborhood);
    const categoryId = categoryIds.get(seed.category);
    if (!neighborhood || !categoryId) throw new Error(`invalid seed business ${seed.slug}`);
    await db.transaction(async (tx) => {
      const [business] = await tx
        .insert(businesses)
        .values({
          cityId: city.id,
          slug: seed.slug,
          name: seed.name,
          claimState: 'claimed',
          moderationStatus: 'approved',
        })
        .onConflictDoNothing()
        .returning({ id: businesses.id });
      if (!business) return;
      const businessId = business.id;
      await tx.insert(businessMembers).values({
        businessId,
        userId: ownerUserId,
        role: 'owner',
        status: 'active',
        joinedAt: new Date(),
      });
      await tx
        .insert(businessCapabilities)
        .values({ businessId, capability: 'on_demand_services' });
      await tx.insert(businessQuoteCategories).values({ businessId, categoryId });
      await tx.insert(businessLocations).values({
        businessId,
        name: 'Atendimento',
        latitude: neighborhood.centroidLatitude,
        longitude: neighborhood.centroidLongitude,
        locationPrecision: 'neighborhood',
        coordinatesSource: 'neighborhood_centroid',
        isPrimary: true,
      });
    });
  }

  const [otherCity] = await db
    .select({ id: cities.id })
    .from(cities)
    .where(eq(cities.slug, SEED_OTHER_CITY.slug));
  const otherCategoryId = categoryIds.get(SEED_OTHER_BUSINESS.category);
  if (!otherCity || !otherCategoryId) throw new Error('second city seed missing');
  await db.transaction(async (tx) => {
    const [business] = await tx
      .insert(businesses)
      .values({
        cityId: otherCity.id,
        slug: SEED_OTHER_BUSINESS.slug,
        name: SEED_OTHER_BUSINESS.name,
        claimState: 'claimed',
        moderationStatus: 'approved',
      })
      .onConflictDoNothing()
      .returning({ id: businesses.id });
    if (!business) return;
    await tx.insert(businessMembers).values({
      businessId: business.id,
      userId: ownerUserId,
      role: 'owner',
      status: 'active',
      joinedAt: new Date(),
    });
    await tx
      .insert(businessQuoteCategories)
      .values({ businessId: business.id, categoryId: otherCategoryId });
  });

  await db.transaction(async (tx) => {
    const [business] = await tx
      .insert(businesses)
      .values({
        cityId: city.id,
        slug: SEED_UNCLAIMED.slug,
        name: SEED_UNCLAIMED.name,
        phoneE164: SEED_UNCLAIMED.phoneE164,
        email: SEED_UNCLAIMED.email,
        moderationStatus: 'approved',
      })
      .onConflictDoNothing()
      .returning({ id: businesses.id });
    if (!business) return;
    const categoryId = categoryIds.get(SEED_UNCLAIMED.category);
    if (!categoryId) throw new Error('seed category missing');
    await tx.insert(businessQuoteCategories).values({ businessId: business.id, categoryId });
    await tx
      .insert(businessLocations)
      .values({ businessId: business.id, name: 'Referência', district: SEED_UNCLAIMED.district });
    await tx.insert(businessSources).values({
      businessId: business.id,
      sourceKind: 'public_source',
      sourceName: 'Lista fictícia de desenvolvimento',
      collectedAt: new Date(),
      purpose: 'Dado sintético para desenvolvimento',
      lawfulBasis: 'Não se aplica: dado fictício',
    });
  });
}
