import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database } from '../../../database/client.js';
import {
  availabilityRules,
  businessCapabilities,
  businessClaims,
  businesses,
  businessLocations,
  businessQuoteCategories,
  businessServiceAreas,
  businessSources,
  categories,
  cities,
  items,
  itemStaff,
  staffMembers,
} from '../../../database/schema/index.js';

export type BusinessRow = typeof businesses.$inferSelect;

const hasFreshSource = sql`exists (
  select 1 from ${businessSources}
  where ${businessSources.businessId} = ${businesses.id}
    and coalesce(${businessSources.lastVerifiedAt}, ${businessSources.collectedAt}) > now() - interval '180 days'
)`;

@Injectable()
export class DiscoveryRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** De todos os tipos de categoria. */
  activeCategories() {
    return this.db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        kind: categories.kind,
        slug: categories.slug,
        name: categories.name,
      })
      .from(categories)
      .where(and(eq(categories.isActive, true), isNull(categories.deletedAt)));
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  async pageCategories(limit: number, after: CursorKey | null) {
    const parent = alias(categories, 'parent');
    const at = sql`date_trunc('milliseconds', ${categories.createdAt})`;
    return this.db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        parentSlug: parent.slug,
        createdAt: categories.createdAt,
      })
      .from(categories)
      .leftJoin(
        parent,
        and(
          eq(parent.id, categories.parentId),
          eq(parent.isActive, true),
          isNull(parent.deletedAt),
        ),
      )
      .where(
        and(
          eq(categories.kind, 'item'),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
          after
            ? sql`(${at}, ${categories.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(categories.id))
      .limit(limit + 1);
  }

  /**
   * Publicáveis da cidade: aprovados, sem exclusão nem oposição. Quem não tem responsável só entra com origem
   * revalidada há menos de 180 dias.
   */
  listPublishable(cityId: string): Promise<BusinessRow[]> {
    return this.db
      .select()
      .from(businesses)
      .where(
        and(
          eq(businesses.cityId, cityId),
          eq(businesses.moderationStatus, 'approved'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
          or(eq(businesses.claimState, 'claimed'), hasFreshSource),
        ),
      );
  }

  /** Perfil sem responsável que pode ter página mínima. */
  async findUnclaimed(slug: string) {
    const [row] = await this.db
      .select({ business: businesses, cityName: cities.name })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
          ne(businesses.claimState, 'claimed'),
          hasFreshSource,
        ),
      );
    return row;
  }

  /** Perfil aprovado e com responsável, com o nome da cidade. */
  async findProfile(slug: string) {
    const [row] = await this.db
      .select({ business: businesses, cityName: cities.name, timezone: cities.timezone })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
        ),
      );
    return row;
  }

  /** Negócios com reivindicação aprovada: a única origem do selo de cadastro verificado. */
  async verifiedAmong(businessIds: readonly string[]): Promise<Set<string>> {
    if (businessIds.length === 0) return new Set();
    const rows = await this.db
      .select({ businessId: businessClaims.businessId })
      .from(businessClaims)
      .where(
        and(
          inArray(businessClaims.businessId, [...businessIds]),
          eq(businessClaims.status, 'approved'),
        ),
      );
    return new Set(rows.map((row) => row.businessId));
  }

  /**
   * Expediente cadastrado e algo para marcar: serviço com quem atenda e agenda ligada, ou item de preço
   * fixo para retirar, com o catálogo à mostra.
   */
  async bookableAmong(businessIds: readonly string[]): Promise<Set<string>> {
    if (businessIds.length === 0) return new Set();
    const service = and(
      eq(items.action, 'book'),
      eq(businesses.bookingEnabled, true),
      sql`exists (select 1 from ${businessCapabilities}
        where ${businessCapabilities.businessId} = ${items.businessId}
        and ${businessCapabilities.capability} = 'scheduled_services')`,
      sql`(exists (select 1 from ${itemStaff} join ${staffMembers}
          on ${staffMembers.id} = ${itemStaff.staffMemberId}
          where ${itemStaff.itemId} = ${items.id} and ${staffMembers.isActive}
          and ${staffMembers.deletedAt} is null)
        or not exists (select 1 from ${itemStaff} join ${staffMembers}
          on ${staffMembers.id} = ${itemStaff.staffMemberId}
          where ${itemStaff.itemId} = ${items.id} and ${staffMembers.deletedAt} is null))`,
    );
    const pickup = and(
      eq(items.action, 'order'),
      eq(items.priceType, 'fixed'),
      eq(businesses.catalogVisible, true),
    );
    const rows = await this.db
      .selectDistinct({ businessId: items.businessId })
      .from(items)
      .innerJoin(businesses, eq(businesses.id, items.businessId))
      .where(
        and(
          inArray(items.businessId, [...businessIds]),
          eq(items.status, 'published'),
          isNull(items.deletedAt),
          sql`exists (select 1 from ${availabilityRules}
            where ${availabilityRules.businessId} = ${items.businessId})`,
          or(service, pickup),
        ),
      );
    return new Set(rows.map((row) => row.businessId));
  }

  /** Perfis reivindicados e aprovados em cidade ativa; o plano vigente filtra depois. */
  async claimedApproved() {
    return this.db
      .select({ id: businesses.id, slug: businesses.slug, updatedAt: businesses.updatedAt })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
        ),
      )
      .orderBy(asc(businesses.slug));
  }

  /** Horários do negócio (não de um profissional), do mais cedo ao mais tarde em cada dia. */
  async businessHours(businessId: string) {
    return this.db
      .select({
        weekday: availabilityRules.weekday,
        start: availabilityRules.startLocalTime,
        end: availabilityRules.endLocalTime,
      })
      .from(availabilityRules)
      .where(
        and(eq(availabilityRules.businessId, businessId), isNull(availabilityRules.staffMemberId)),
      )
      .orderBy(asc(availabilityRules.weekday), asc(availabilityRules.startLocalTime));
  }

  async acceptsScheduling(businessId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ capability: businessCapabilities.capability })
      .from(businessCapabilities)
      .innerJoin(
        businesses,
        and(
          eq(businesses.id, businessCapabilities.businessId),
          eq(businesses.bookingEnabled, true),
        ),
      )
      .where(
        and(
          eq(businessCapabilities.businessId, businessId),
          eq(businessCapabilities.capability, 'scheduled_services'),
        ),
      );
    return Boolean(row);
  }

  /** Perfil aprovado e com responsável, o único que expõe contato. */
  async findContactable(slug: string) {
    const [row] = await this.db
      .select({
        id: businesses.id,
        name: businesses.name,
        slug: businesses.slug,
        phoneE164: businesses.phoneE164,
        catalogVisible: businesses.catalogVisible,
        whatsappEnabled: businesses.whatsappEnabled,
      })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
        ),
      );
    return row;
  }

  async latestSource(businessId: string) {
    const [row] = await this.db
      .select()
      .from(businessSources)
      .where(eq(businessSources.businessId, businessId))
      .orderBy(desc(businessSources.collectedAt))
      .limit(1);
    return row;
  }

  async details(businessIds: string[]) {
    if (businessIds.length === 0) {
      return { locations: [], areas: [], quoteCategories: [], items: [] };
    }
    const [locations, areas, quoteCategories, published] = await Promise.all([
      this.db
        .select()
        .from(businessLocations)
        .where(
          and(
            inArray(businessLocations.businessId, businessIds),
            isNull(businessLocations.deletedAt),
          ),
        ),
      this.db
        .select()
        .from(businessServiceAreas)
        .where(
          and(
            inArray(businessServiceAreas.businessId, businessIds),
            isNull(businessServiceAreas.deletedAt),
          ),
        ),
      this.db
        .select()
        .from(businessQuoteCategories)
        .where(
          and(
            inArray(businessQuoteCategories.businessId, businessIds),
            eq(businessQuoteCategories.isActive, true),
          ),
        ),
      this.db
        .select()
        .from(items)
        .where(
          and(
            inArray(items.businessId, businessIds),
            eq(items.status, 'published'),
            isNull(items.deletedAt),
          ),
        )
        .orderBy(asc(items.createdAt), asc(items.id)),
    ]);
    return { locations, areas, quoteCategories, items: published };
  }
}
