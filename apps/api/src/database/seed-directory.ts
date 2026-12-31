/** Cidades, categorias e negócios sintéticos de desenvolvimento, com os bairros reais de Socorro. Idempotente por slug. */
import { and, eq, isNull } from 'drizzle-orm';

import { NeighborhoodsRepository } from '../modules/businesses/location/neighborhoods.repository.js';
import type { Database } from './client.js';
import { SOCORRO_NEIGHBORHOODS } from './data/socorro-neighborhoods.js';
import {
  availabilityRules,
  businesses,
  businessCapabilities,
  businessLocations,
  businessMembers,
  businessQuoteCategories,
  businessSources,
  categories,
  cities,
  items,
  itemStaff,
  staffMembers,
} from './schema/index.js';
import {
  SEED_BUSINESSES,
  SEED_CATEGORIES,
  SEED_CITY,
  SEED_FOOD,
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
      eq(categories.kind, 'item'),
      eq(categories.slug, slug),
      isNull(categories.deletedAt),
    );
    let [row] = await db.select({ id: categories.id }).from(categories).where(where);
    if (!row) {
      [row] = await db
        .insert(categories)
        .values({
          kind: 'item',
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
      .values({ ...category, kind: 'item' })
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

/** Segunda a sábado, com almoço. */
export const SEED_WEEKDAYS = [1, 2, 3, 4, 5, 6];
export const SEED_PERIODS = [
  ['08:00', '12:00'],
  ['13:00', '18:00'],
] as const;
const SEED_SERVICES = [
  { slug: 'avaliacao-rapida', name: 'Avaliação rápida', durationMinutes: 30 },
  { slug: 'visita-tecnica', name: 'Visita técnica', durationMinutes: 60 },
] as const;
/** Um dos negócios tem equipe, para a marcação por profissional. */
const SEED_STAFFED = 'eletrica-exemplo-norte';

/**
 * Agenda dos negócios do seed, para testar a marcação. Fica fora de `seedDirectory` para os testes que
 * usam o diretório continuarem sem itens. Só completa o que falta: não sobrescreve ajuste feito à mão.
 */
export async function seedSchedules(db: Database): Promise<void> {
  for (const seed of SEED_BUSINESSES) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'item'),
          eq(categories.slug, seed.category),
          isNull(categories.deletedAt),
        ),
      );
    if (category) await seedSchedule(db, seed.slug, category.id);
  }
}

async function seedSchedule(db: Database, slug: string, categoryId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [business] = await tx
      .select({ id: businesses.id, timezone: businesses.defaultTimezone })
      .from(businesses)
      .where(eq(businesses.slug, slug));
    if (!business) return;
    const businessId = business.id;
    await tx
      .insert(businessCapabilities)
      .values({ businessId, capability: 'scheduled_services' })
      .onConflictDoNothing();

    const rules = await tx
      .select({ weekday: availabilityRules.weekday })
      .from(availabilityRules)
      .where(
        and(eq(availabilityRules.businessId, businessId), isNull(availabilityRules.staffMemberId)),
      );
    const set = new Set(rules.map((rule) => rule.weekday));
    const missing = SEED_WEEKDAYS.filter((weekday) => !set.has(weekday));
    if (missing.length > 0) {
      await tx.insert(availabilityRules).values(
        missing.flatMap((weekday) =>
          SEED_PERIODS.map(([startLocalTime, endLocalTime]) => ({
            businessId,
            weekday,
            startLocalTime,
            endLocalTime,
            timezone: business.timezone,
          })),
        ),
      );
    }

    const [existing] = await tx
      .select({ id: items.id })
      .from(items)
      .where(and(eq(items.businessId, businessId), eq(items.action, 'book')))
      .limit(1);
    if (existing) return;
    const created = await tx
      .insert(items)
      .values(
        SEED_SERVICES.map((service) => ({
          ...service,
          businessId,
          categoryId,
          action: 'book' as const,
          fulfillmentMode: 'at_customer' as const,
          priceType: 'on_request' as const,
          status: 'published' as const,
        })),
      )
      .onConflictDoNothing()
      .returning({ id: items.id });
    if (slug !== SEED_STAFFED || created.length === 0) return;
    const [member] = await tx
      .insert(staffMembers)
      .values({ businessId, displayName: 'Ana Exemplo' })
      .returning({ id: staffMembers.id });
    if (!member) return;
    await tx
      .insert(itemStaff)
      .values(created.map((item) => ({ itemId: item.id, staffMemberId: member.id })));
  });
}

/**
 * Comida do desenvolvimento: aberta de segunda a sábado, itens de pedido com preço fixo. Também fica
 * fora de `seedDirectory`, para os testes do diretório não ganharem negócios a mais.
 */
export async function seedFood(db: Database, ownerUserId: string): Promise<void> {
  const [city] = await db
    .select({ id: cities.id })
    .from(cities)
    .where(eq(cities.slug, SEED_CITY.slug));
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.kind, 'item'),
        eq(categories.slug, 'alimentos'),
        isNull(categories.deletedAt),
      ),
    );
  if (!city || !category) throw new Error('run seedDirectory before seedFood');

  for (const seed of SEED_FOOD) {
    const neighborhood = SOCORRO_NEIGHBORHOODS.find((item) => item.slug === seed.neighborhood);
    if (!neighborhood) throw new Error(`invalid seed business ${seed.slug}`);
    await db.transaction(async (tx) => {
      const [business] = await tx
        .insert(businesses)
        .values({
          cityId: city.id,
          slug: seed.slug,
          name: seed.name,
          description: seed.description,
          claimState: 'claimed',
          moderationStatus: 'approved',
        })
        .onConflictDoNothing()
        .returning({ id: businesses.id, timezone: businesses.defaultTimezone });
      if (!business) return;
      const businessId = business.id;
      await tx.insert(businessMembers).values({
        businessId,
        userId: ownerUserId,
        role: 'owner',
        status: 'active',
        joinedAt: new Date(),
      });
      await tx.insert(businessQuoteCategories).values({ businessId, categoryId: category.id });
      await tx.insert(businessLocations).values({
        businessId,
        name: 'Retirada',
        latitude: neighborhood.centroidLatitude,
        longitude: neighborhood.centroidLongitude,
        locationPrecision: 'neighborhood',
        coordinatesSource: 'neighborhood_centroid',
        isPrimary: true,
      });
      await tx.insert(availabilityRules).values(
        SEED_WEEKDAYS.flatMap((weekday) =>
          SEED_PERIODS.map(([startLocalTime, endLocalTime]) => ({
            businessId,
            weekday,
            startLocalTime,
            endLocalTime,
            timezone: business.timezone,
          })),
        ),
      );
      await tx.insert(items).values(
        seed.items.map((item) => ({
          businessId,
          categoryId: category.id,
          slug: item.slug,
          name: item.name,
          action: 'order' as const,
          fulfillmentMode: 'at_business' as const,
          priceType: 'fixed' as const,
          priceMinMinor: item.priceMinor,
          status: 'published' as const,
        })),
      );
    });
  }
}

/**
 * Telefone comercial **fictício** nos negócios do seed, para o botão de WhatsApp aparecer. Fora de
 * `seedDirectory`, e só preenche quem está sem número.
 */
export async function seedPhones(db: Database): Promise<void> {
  const slugs = [...SEED_BUSINESSES, ...SEED_FOOD].map((seed) => seed.slug);
  for (const [index, slug] of slugs.entries()) {
    await db
      .update(businesses)
      .set({ phoneE164: `+55199000001${String(index + 1).padStart(2, '0')}` })
      .where(and(eq(businesses.slug, slug), isNull(businesses.phoneE164)));
  }
}
