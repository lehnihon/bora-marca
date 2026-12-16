import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';

import type { ProductOptionGroup } from '@bora-marca/contracts';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import {
  businessCapabilities,
  categories,
  productOptionGroups,
  productOptions,
  products,
} from '../../../database/schema/index.js';

export type ProductValues = Omit<
  typeof products.$inferInsert,
  'id' | 'businessId' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

const columns = {
  id: products.id,
  name: products.name,
  description: products.description,
  categorySlug: categories.slug,
  productKind: products.productKind,
  fulfillmentMode: products.fulfillmentMode,
  priceType: products.priceType,
  priceMinMinor: products.priceMinMinor,
  priceMaxMinor: products.priceMaxMinor,
  priceNote: products.priceNote,
  isAvailable: products.isAvailable,
  preparationMinutes: products.preparationMinutes,
  minimumLeadTimeMinutes: products.minimumLeadTimeMinutes,
  status: products.status,
  createdAt: products.createdAt,
};

const live = (businessId: string) =>
  and(eq(products.businessId, businessId), isNull(products.deletedAt));

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  page(businessId: string, limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${products.createdAt})`;
    return this.db
      .select(columns)
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(
        and(
          live(businessId),
          after
            ? sql`(${at}, ${products.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(products.id))
      .limit(limit + 1);
  }

  async find(businessId: string, productId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select(columns)
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(and(live(businessId), eq(products.id, productId)));
    return row;
  }

  /** Grupos vigentes de cada produto, na ordem cadastrada. */
  async optionGroups(productIds: readonly string[], db: DbOrTx = this.db) {
    const byProduct = new Map<string, ProductOptionGroup[]>();
    if (productIds.length === 0) return byProduct;
    const rows = await db
      .select({ group: productOptionGroups, option: productOptions })
      .from(productOptionGroups)
      .innerJoin(productOptions, eq(productOptions.groupId, productOptionGroups.id))
      .where(
        and(
          inArray(productOptionGroups.productId, [...productIds]),
          isNull(productOptionGroups.deletedAt),
          isNull(productOptions.deletedAt),
        ),
      )
      .orderBy(asc(productOptionGroups.sortOrder), asc(productOptions.sortOrder));
    const groups = new Map<string, ProductOptionGroup>();
    for (const { group, option } of rows) {
      let entry = groups.get(group.id);
      if (!entry) {
        const { name, minSelections, maxSelections } = group;
        entry = { name, minSelections, maxSelections, options: [] };
        groups.set(group.id, entry);
        byProduct.set(group.productId, [...(byProduct.get(group.productId) ?? []), entry]);
      }
      const { name, additionalPriceMinor, isAvailable } = option;
      entry.options.push({ name, additionalPriceMinor, isAvailable });
    }
    return byProduct;
  }

  /** Os grupos anteriores ficam encerrados: um pedido futuro ainda poderá apontar para eles. */
  async replaceOptionGroups(
    productId: string,
    groups: readonly ProductOptionGroup[],
    db: DbOrTx,
  ): Promise<void> {
    await db
      .update(productOptionGroups)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(
        and(eq(productOptionGroups.productId, productId), isNull(productOptionGroups.deletedAt)),
      );
    for (const [sortOrder, { options, ...group }] of groups.entries()) {
      const [row] = await db
        .insert(productOptionGroups)
        .values({ ...group, productId, sortOrder, isRequired: group.minSelections > 0 })
        .returning({ id: productOptionGroups.id });
      if (!row) throw new Error('option group not inserted');
      await db
        .insert(productOptions)
        .values(options.map((option, index) => ({ ...option, groupId: row.id, sortOrder: index })));
    }
  }

  async productCategoryId(slug: string, db: DbOrTx): Promise<string | undefined> {
    const [row] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'product'),
          eq(categories.slug, slug),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
      );
    return row?.id;
  }

  async slugTaken(businessId: string, slug: string, exceptId: string | null, db: DbOrTx) {
    const [row] = await db
      .select({ id: products.id })
      .from(products)
      .where(
        and(
          live(businessId),
          eq(products.slug, slug),
          exceptId ? ne(products.id, exceptId) : undefined,
        ),
      );
    return Boolean(row);
  }

  async insert(businessId: string, values: ProductValues, db: DbOrTx): Promise<string> {
    const [row] = await db
      .insert(products)
      .values({ ...values, businessId })
      .returning({ id: products.id });
    if (!row) throw new Error('service not inserted');
    return row.id;
  }

  async update(productId: string, values: ProductValues, db: DbOrTx): Promise<void> {
    await db
      .update(products)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(products.id, productId));
  }

  async archive(productId: string, db: DbOrTx): Promise<void> {
    const now = new Date();
    await db
      .update(products)
      .set({ status: 'archived', deletedAt: now, updatedAt: now })
      .where(eq(products.id, productId));
  }

  async addCapability(businessId: string, db: DbOrTx): Promise<void> {
    await db
      .insert(businessCapabilities)
      .values({ businessId, capability: 'products' })
      .onConflictDoNothing();
  }
}
