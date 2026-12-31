/**
 * Profissional pago completo do desenvolvimento, para ver a página pública do plano: descrição,
 * horários, itens com preço e promoção. O negócio e o plano nascem em `seedLevels`.
 */
import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from './client.js';
import { SEED_PERIODS, SEED_WEEKDAYS } from './seed-directory.js';
import {
  availabilityRules,
  businessCapabilities,
  businesses,
  businessMembers,
  categories,
  items,
  promotionPosts,
} from './schema/index.js';

export const SHOWCASE_SLUG = 'eletrica-exemplo-plano';

const ITEMS = [
  { slug: 'visita-tecnica', name: 'Visita técnica', durationMinutes: 60, price: 9000 },
  { slug: 'troca-de-disjuntor', name: 'Troca de disjuntor', durationMinutes: 45, price: 12000 },
  {
    slug: 'instalacao-de-chuveiro',
    name: 'Instalação de chuveiro',
    durationMinutes: 60,
    price: 15000,
  },
];

const DESCRIPTION =
  'Profissional fictício de exemplo: instalações e reparos elétricos em casas e comércios, ' +
  'com visita agendada e orçamento antes do serviço.';

const WEEK = 7 * 86_400_000;

export async function seedShowcase(db: Database): Promise<void> {
  const [business] = await db.select().from(businesses).where(eq(businesses.slug, SHOWCASE_SLUG));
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
  if (!business || !category) throw new Error('run seedLevels before seedShowcase');
  const [owner] = await db
    .select({ userId: businessMembers.userId })
    .from(businessMembers)
    .where(and(eq(businessMembers.businessId, business.id), eq(businessMembers.role, 'owner')));
  if (!owner) throw new Error('showcase owner missing');

  await db.transaction(async (tx) => {
    await tx
      .update(businesses)
      .set({ description: DESCRIPTION })
      .where(eq(businesses.id, business.id));
    await tx
      .insert(businessCapabilities)
      .values({ businessId: business.id, capability: 'scheduled_services' })
      .onConflictDoNothing();

    const [rule] = await tx
      .select({ id: availabilityRules.id })
      .from(availabilityRules)
      .where(eq(availabilityRules.businessId, business.id))
      .limit(1);
    if (!rule) {
      await tx.insert(availabilityRules).values(
        SEED_WEEKDAYS.flatMap((weekday) =>
          SEED_PERIODS.map(([startLocalTime, endLocalTime]) => ({
            businessId: business.id,
            weekday,
            startLocalTime,
            endLocalTime,
            timezone: business.defaultTimezone,
          })),
        ),
      );
    }

    await tx
      .insert(items)
      .values(
        ITEMS.map(({ price, ...item }) => ({
          ...item,
          businessId: business.id,
          categoryId: category.id,
          action: 'book' as const,
          fulfillmentMode: 'at_customer' as const,
          priceType: 'fixed' as const,
          priceMinMinor: price,
          status: 'published' as const,
        })),
      )
      .onConflictDoNothing();

    const now = new Date();
    await tx
      .insert(promotionPosts)
      .values({
        businessId: business.id,
        cityId: business.cityId,
        createdByUserId: owner.userId,
        kind: 'custom',
        itemId: null,
        categoryId: category.id,
        title: 'Visita técnica sem custo ao fechar o serviço',
        description: 'Exemplo fictício de promoção para ver o perfil pago completo.',
        status: 'active',
        startsAt: now,
        endsAt: new Date(now.getTime() + WEEK),
        publishedAt: now,
        idempotencyKey: 'seed:promotion:showcase',
      })
      .onConflictDoNothing();
  });
}
