/**
 * Profissionais **fictícios** para ver as medalhas e os destaques da listagem (TASK-050). Cada um tem
 * o próprio dono, porque o nível é da pessoa. Idempotente.
 */
import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from './client.js';
import {
  businessCapabilities,
  businesses,
  businessLocations,
  businessMembers,
  businessQuoteCategories,
  categories,
  cities,
  plans,
  pointTransactions,
  subscriptions,
} from './schema/index.js';
import { SEED_CITY } from './seed-data.js';
import { SOCORRO_NEIGHBORHOODS } from './data/socorro-neighborhoods.js';

export const SEED_LEVELS = [
  { key: 'diamante-plano', name: 'Elétrica Exemplo Diamante Plus', points: 1600, plan: true },
  { key: 'diamante', name: 'Elétrica Exemplo Diamante', points: 1520, plan: false },
  { key: 'plano', name: 'Elétrica Exemplo Plus', points: 0, plan: true },
  { key: 'platina', name: 'Elétrica Exemplo Platina', points: 750, plan: false },
  { key: 'ouro', name: 'Elétrica Exemplo Ouro', points: 320, plan: false },
] as const;

const YEAR = 365 * 24 * 60 * 60 * 1000;

export async function seedLevels(
  db: Database,
  ownerOf: (email: string, name: string) => Promise<string>,
  grantedByUserId: string,
): Promise<void> {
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
        eq(categories.slug, 'eletrica'),
        isNull(categories.deletedAt),
      ),
    );
  const [plan] = await db.select().from(plans).where(eq(plans.code, 'professional_plus'));
  const neighborhood = SOCORRO_NEIGHBORHOODS.find((item) => item.slug === 'centro');
  if (!city || !category || !plan || !neighborhood) {
    throw new Error('run migrations and seedDirectory before seedLevels');
  }

  for (const [index, seed] of SEED_LEVELS.entries()) {
    const userId = await ownerOf(`${seed.key}@bora-marca.test`, `Dono ${seed.name}`);
    const slug = `eletrica-exemplo-${seed.key}`;
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(businesses)
        .values({
          cityId: city.id,
          slug,
          name: seed.name,
          description: 'Profissional fictício para ver níveis e destaques.',
          phoneE164: `+55199000002${String(index + 1).padStart(2, '0')}`,
          claimState: 'claimed',
          moderationStatus: 'approved',
        })
        .onConflictDoNothing()
        .returning({ id: businesses.id });
      if (created) {
        const businessId = created.id;
        await tx.insert(businessMembers).values({
          businessId,
          userId,
          role: 'owner',
          status: 'active',
          joinedAt: new Date(),
        });
        await tx
          .insert(businessCapabilities)
          .values({ businessId, capability: 'on_demand_services' });
        await tx.insert(businessQuoteCategories).values({ businessId, categoryId: category.id });
        await tx.insert(businessLocations).values({
          businessId,
          name: 'Atendimento',
          latitude: neighborhood.centroidLatitude,
          longitude: neighborhood.centroidLongitude,
          locationPrecision: 'neighborhood',
          coordinatesSource: 'neighborhood_centroid',
          isPrimary: true,
        });
      }
      // Ajuste, não `earn`: a reconciliação não estorna pontos sem fato de origem.
      if (seed.points > 0) {
        await tx
          .insert(pointTransactions)
          .values({
            userId,
            points: seed.points,
            transactionType: 'adjustment',
            eventType: 'seed_level',
            sourceEventKey: 'seed:level',
            occurredAt: new Date(),
          })
          .onConflictDoNothing();
      }
      if (seed.plan) {
        const [business] = await tx
          .select({ id: businesses.id })
          .from(businesses)
          .where(eq(businesses.slug, slug));
        if (!business) throw new Error(`seed business ${slug} not found`);
        const now = new Date();
        await tx
          .insert(subscriptions)
          .values({
            userId,
            planId: plan.id,
            audience: plan.audience,
            businessId: business.id,
            status: 'comped',
            source: 'manual_grant',
            startsAt: now,
            currentPeriodStart: now,
            currentPeriodEnd: new Date(now.getTime() + YEAR),
            grantedByUserId,
            grantReason: 'seed de desenvolvimento',
          })
          .onConflictDoNothing();
      }
    });
  }
}
