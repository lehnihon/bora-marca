/** Promoções **fictícias** para ver a home (TASK-051). Rodar de novo renova a validade. */
import { and, eq } from 'drizzle-orm';

import type { Database } from './client.js';
import { businesses, categories, items, promotionPosts } from './schema/index.js';

const PROMOTIONS = [
  {
    business: 'padaria-exemplo',
    item: 'Pão de queijo (6 un.)',
    title: 'Pão de queijo quentinho no fim da tarde',
    description: 'Fornada das 17h com preço especial para retirada no local.',
  },
  {
    business: 'marmitaria-exemplo',
    item: 'Marmita da casa',
    title: 'Marmita da semana',
    description: 'Cinco almoços caseiros combinados de uma vez, com retirada no balcão.',
  },
  {
    business: 'doceria-exemplo',
    item: 'Brigadeiro',
    title: 'Caixa de brigadeiro para a festa',
    description: 'Encomende com antecedência e escolha os sabores da caixa.',
  },
  {
    business: 'eletrica-exemplo-norte',
    item: null,
    title: 'Revisão de tomadas antes do verão',
    description: 'Conferência das tomadas e do quadro da casa em uma única visita.',
  },
] as const;

const DAYS = 30;

export async function seedPromotions(db: Database, ownerUserId: string): Promise<void> {
  const now = new Date();
  const endsAt = new Date(now.getTime() + DAYS * 24 * 60 * 60 * 1000);
  for (const seed of PROMOTIONS) {
    const [business] = await db
      .select({ id: businesses.id, cityId: businesses.cityId })
      .from(businesses)
      .where(eq(businesses.slug, seed.business));
    if (!business) throw new Error(`run seedFood before seedPromotions: ${seed.business}`);
    const [item] = seed.item
      ? await db
          .select({ id: items.id, categoryId: items.categoryId })
          .from(items)
          .where(and(eq(items.businessId, business.id), eq(items.name, seed.item)))
      : [];
    const [fallback] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.kind, 'item'), eq(categories.slug, 'eletrica')));
    const categoryId = item?.categoryId ?? fallback?.id;
    if (!categoryId) throw new Error(`seed category missing for ${seed.business}`);

    const key = `seed:promotion:${seed.business}`;
    const [existing] = await db
      .select({ id: promotionPosts.id })
      .from(promotionPosts)
      .where(
        and(
          eq(promotionPosts.createdByUserId, ownerUserId),
          eq(promotionPosts.idempotencyKey, key),
        ),
      );
    if (existing) {
      await db
        .update(promotionPosts)
        // Início e fim andam juntos: o banco limita o período a 30 dias.
        .set({ status: 'active', startsAt: now, endsAt, updatedAt: now })
        .where(eq(promotionPosts.id, existing.id));
      continue;
    }
    await db.insert(promotionPosts).values({
      businessId: business.id,
      cityId: business.cityId,
      createdByUserId: ownerUserId,
      kind: item ? 'item' : 'custom',
      itemId: item?.id ?? null,
      categoryId,
      title: seed.title,
      description: seed.description,
      status: 'active',
      startsAt: now,
      endsAt,
      publishedAt: now,
      idempotencyKey: key,
    });
  }
}
