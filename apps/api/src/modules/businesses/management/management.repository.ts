import type { BusinessTools } from '@bora-marca/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessManagerRole } from '@bora-marca/contracts';
import { and, asc, eq, inArray, isNull, notInArray, sql } from 'drizzle-orm';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import {
  businesses,
  businessMembers,
  businessQuoteCategories,
  categories,
  cities,
} from '../../../database/schema/index.js';

const MANAGER_ROLES: BusinessManagerRole[] = ['owner', 'manager'];

/** Só vínculos ativos de quem administra, em negócio reivindicado e não excluído. */
const managedBy = (userId: string) =>
  and(
    eq(businessMembers.userId, userId),
    eq(businessMembers.status, 'active'),
    inArray(businessMembers.role, MANAGER_ROLES),
    eq(businesses.claimState, 'claimed'),
    isNull(businesses.deletedAt),
  );

@Injectable()
export class ManagementRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  pageManaged(userId: string, limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${businesses.createdAt})`;
    return this.db
      .select({
        id: businesses.id,
        name: businesses.name,
        slug: businesses.slug,
        role: businessMembers.role,
        createdAt: businesses.createdAt,
      })
      .from(businessMembers)
      .innerJoin(businesses, eq(businesses.id, businessMembers.businessId))
      .where(
        and(
          managedBy(userId),
          after
            ? sql`(${at}, ${businesses.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(businesses.id))
      .limit(limit + 1);
  }

  async findManaged(userId: string, businessId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select({ business: businesses, role: businessMembers.role, cityName: cities.name })
      .from(businessMembers)
      .innerJoin(businesses, eq(businesses.id, businessMembers.businessId))
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(and(managedBy(userId), eq(businesses.id, businessId)));
    return row;
  }

  quoteCategorySlugs(businessId: string, db: DbOrTx = this.db) {
    return db
      .select({ slug: categories.slug })
      .from(businessQuoteCategories)
      .innerJoin(categories, eq(categories.id, businessQuoteCategories.categoryId))
      .where(
        and(
          eq(businessQuoteCategories.businessId, businessId),
          eq(businessQuoteCategories.isActive, true),
        ),
      )
      .orderBy(asc(categories.slug));
  }

  serviceCategoriesBySlug(slugs: string[], db: DbOrTx) {
    return db
      .select({ id: categories.id, slug: categories.slug })
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'service'),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
          inArray(categories.slug, slugs),
        ),
      );
  }

  /** Só grava se a versão ainda for a lida; `false` indica edição concorrente. */
  async updatePresentation(
    businessId: string,
    version: number,
    values: { name: string; description: string | null; phoneE164: string | null },
    db: DbOrTx,
  ): Promise<boolean> {
    const rows = await db
      .update(businesses)
      .set({ ...values, version: version + 1, updatedAt: new Date() })
      .where(and(eq(businesses.id, businessId), eq(businesses.version, version)))
      .returning({ id: businesses.id });
    return rows.length > 0;
  }

  /** Não mexe em `version`: ligar uma ferramenta não invalida a edição do cadastro aberta. */
  async updateTools(businessId: string, tools: BusinessTools, db: DbOrTx): Promise<void> {
    await db
      .update(businesses)
      .set({
        bookingEnabled: tools.booking,
        catalogVisible: tools.catalog,
        whatsappEnabled: tools.whatsapp,
        updatedAt: new Date(),
      })
      .where(eq(businesses.id, businessId));
  }

  /** Categorias retiradas ficam inativas, sem apagar o histórico do vínculo. */
  async replaceQuoteCategories(businessId: string, categoryIds: string[], db: DbOrTx) {
    await db
      .update(businessQuoteCategories)
      .set({ isActive: false, updatedAt: new Date() })
      .where(
        and(
          eq(businessQuoteCategories.businessId, businessId),
          notInArray(businessQuoteCategories.categoryId, categoryIds),
        ),
      );
    await db
      .insert(businessQuoteCategories)
      .values(categoryIds.map((categoryId) => ({ businessId, categoryId })))
      .onConflictDoUpdate({
        target: [businessQuoteCategories.businessId, businessQuoteCategories.categoryId],
        set: { isActive: true, updatedAt: new Date() },
      });
  }
}
