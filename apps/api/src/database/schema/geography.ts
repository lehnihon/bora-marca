/**
 * Cidades e bairros (DATABASE_SCHEMA §4.2, ADR 0010), criados pela TASK-022 porque os centroides exigem a FK de
 * cidade. Negócios, locais e áreas de atendimento chegam na TASK-005.
 */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const coordinate = (name: string, precision: number) =>
  numeric(name, { precision, scale: 6, mode: 'number' });

export const cityStatus = pgEnum('city_status', ['inactive', 'active', 'suspended']);
export const locationPrecision = pgEnum('location_precision', [
  'exact',
  'street',
  'neighborhood',
  'city',
]);

export const cities = pgTable(
  'cities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique(),
    slug: text('slug').notNull().unique(),
    stateCode: text('state_code').notNull().default('SP'),
    countryCode: text('country_code').notNull().default('BR'),
    timezone: text('timezone').notNull().default('America/Sao_Paulo'),
    status: cityStatus('status').notNull().default('inactive'),
    activatedAt: timestamptz('activated_at'),
    deactivatedAt: timestamptz('deactivated_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    check('cities_slug_check', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check('cities_state_code_check', sql`${t.stateCode} ~ '^[A-Z]{2}$'`),
    check('cities_country_code_check', sql`${t.countryCode} ~ '^[A-Z]{2}$'`),
  ],
);

export const neighborhoods = pgTable(
  'neighborhoods',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    centroidLatitude: coordinate('centroid_latitude', 8).notNull(),
    centroidLongitude: coordinate('centroid_longitude', 9).notNull(),
    precision: locationPrecision('precision').notNull().default('neighborhood'),
    source: text('source').notNull(),
    sourceReference: text('source_reference'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('neighborhoods_city_slug_key').on(t.cityId, t.slug),
    index('neighborhoods_city_active_idx').on(t.cityId, t.isActive),
    check('neighborhoods_slug_check', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check('neighborhoods_latitude_check', sql`${t.centroidLatitude} BETWEEN -90 AND 90`),
    check('neighborhoods_longitude_check', sql`${t.centroidLongitude} BETWEEN -180 AND 180`),
    // Um centroide de bairro nunca é um ponto exato.
    check('neighborhoods_precision_check', sql`${t.precision} IN ('neighborhood', 'city')`),
    check('neighborhoods_source_check', sql`length(btrim(${t.source})) > 0`),
  ],
);
