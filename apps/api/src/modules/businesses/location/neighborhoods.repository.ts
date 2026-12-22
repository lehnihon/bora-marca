import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database } from '../../../database/client.js';
import { cities, neighborhoods } from '../../../database/schema/index.js';

export type NeighborhoodRow = typeof neighborhoods.$inferSelect;
export type NeighborhoodInput = Pick<
  typeof neighborhoods.$inferInsert,
  'name' | 'slug' | 'centroidLatitude' | 'centroidLongitude' | 'source' | 'sourceReference'
>;

/** O `Date` do JS só tem milissegundos: o cursor compara o valor truncado. */
const createdAtMs = sql`date_trunc('milliseconds', ${neighborhoods.createdAt})`;

@Injectable()
export class NeighborhoodsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async findActiveCityId(citySlug: string): Promise<string | undefined> {
    const [row] = await this.db
      .select({ id: cities.id })
      .from(cities)
      .where(and(eq(cities.slug, citySlug), eq(cities.status, 'active')));
    return row?.id;
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  async pageActiveCities(limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${cities.createdAt})`;
    return this.db
      .select({
        id: cities.id,
        name: cities.name,
        slug: cities.slug,
        timezone: cities.timezone,
        createdAt: cities.createdAt,
      })
      .from(cities)
      .where(
        and(
          eq(cities.status, 'active'),
          after
            ? sql`(${at}, ${cities.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(cities.id))
      .limit(limit + 1);
  }

  async findActive(cityId: string, slug: string): Promise<NeighborhoodRow | undefined> {
    const [row] = await this.db
      .select()
      .from(neighborhoods)
      .where(
        and(
          eq(neighborhoods.cityId, cityId),
          eq(neighborhoods.slug, slug),
          eq(neighborhoods.isActive, true),
        ),
      );
    return row;
  }

  /** Todos os bairros ativos da cidade: poucas dezenas, usados para achar o mais próximo de uma posição. */
  async listActive(cityId: string): Promise<NeighborhoodRow[]> {
    return this.db
      .select()
      .from(neighborhoods)
      .where(and(eq(neighborhoods.cityId, cityId), eq(neighborhoods.isActive, true)))
      .limit(500);
  }

  /** Devolve `limit + 1` linhas; o excedente indica que há outra página. */
  async pageActive(
    cityId: string,
    limit: number,
    after: CursorKey | null,
  ): Promise<NeighborhoodRow[]> {
    return this.db
      .select()
      .from(neighborhoods)
      .where(
        and(
          eq(neighborhoods.cityId, cityId),
          eq(neighborhoods.isActive, true),
          after
            ? sql`(${createdAtMs}, ${neighborhoods.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(createdAtMs), asc(neighborhoods.id))
      .limit(limit + 1);
  }

  /** Carga administrativa idempotente por `(city_id, slug)`; reexecutar corrige centroide e fonte. */
  async upsertMany(cityId: string, rows: readonly NeighborhoodInput[]): Promise<void> {
    if (rows.length === 0) return;
    await this.db
      .insert(neighborhoods)
      .values(rows.map((row) => ({ ...row, cityId })))
      .onConflictDoUpdate({
        target: [neighborhoods.cityId, neighborhoods.slug],
        set: {
          name: sql`excluded.name`,
          centroidLatitude: sql`excluded.centroid_latitude`,
          centroidLongitude: sql`excluded.centroid_longitude`,
          source: sql`excluded.source`,
          sourceReference: sql`excluded.source_reference`,
          updatedAt: sql`now()`,
        },
      });
  }
}
