import { Inject, Injectable } from '@nestjs/common';
import { asc, eq, isNull, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { categories, cities } from '../../database/schema/index.js';

export type CityRow = typeof cities.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;

@Injectable()
export class AdminDirectoryRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(work: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(work);
  }

  cities(): Promise<CityRow[]> {
    return this.db.select().from(cities).orderBy(asc(cities.name));
  }

  categories(): Promise<CategoryRow[]> {
    return this.db
      .select()
      .from(categories)
      .where(isNull(categories.deletedAt))
      .orderBy(asc(categories.kind), asc(categories.sortOrder), asc(categories.name));
  }

  async city(id: string, tx: DbOrTx): Promise<CityRow | undefined> {
    const [row] = await tx.select().from(cities).where(eq(cities.id, id)).for('update');
    return row;
  }

  async category(id: string, tx: DbOrTx): Promise<CategoryRow | undefined> {
    const [row] = await tx.select().from(categories).where(eq(categories.id, id)).for('update');
    return row;
  }

  /** `undefined` quando o nome ou o slug já existem. */
  async addCity(values: typeof cities.$inferInsert, tx: DbOrTx): Promise<CityRow | undefined> {
    const [row] = await tx.insert(cities).values(values).onConflictDoNothing().returning();
    return row;
  }

  /** `undefined` quando o slug já existe neste tipo. */
  async addCategory(
    values: typeof categories.$inferInsert,
    tx: DbOrTx,
  ): Promise<CategoryRow | undefined> {
    const [row] = await tx.insert(categories).values(values).onConflictDoNothing().returning();
    return row;
  }

  async nameTaken(name: string, exceptId: string, tx: DbOrTx): Promise<boolean> {
    const rows = await tx
      .select({ id: cities.id })
      .from(cities)
      .where(sql`${cities.name} = ${name} AND ${cities.id} <> ${exceptId}`);
    return rows.length > 0;
  }

  async updateCity(id: string, values: Partial<CityRow>, tx: DbOrTx): Promise<CityRow> {
    const [row] = await tx.update(cities).set(values).where(eq(cities.id, id)).returning();
    if (!row) throw new Error('city missing');
    return row;
  }

  async updateCategory(id: string, values: Partial<CategoryRow>, tx: DbOrTx): Promise<CategoryRow> {
    const [row] = await tx.update(categories).set(values).where(eq(categories.id, id)).returning();
    if (!row) throw new Error('category missing');
    return row;
  }
}
