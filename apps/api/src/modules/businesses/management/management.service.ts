import { Inject, Injectable } from '@nestjs/common';
import type {
  BusinessManagerRole,
  BusinessTools,
  ManagedBusiness,
  ManagedBusinessSummary,
  UpdateBusinessRequest,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { notFound } from '../../../common/errors.js';
import { type PageResult, toPage } from '../../../common/page.js';
import type { DbOrTx } from '../../../database/client.js';
import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { invalidCursor } from '../location/neighborhoods.errors.js';
import { staleBusiness, unknownQuoteCategory } from './management.errors.js';
import { ManagementRepository } from './management.repository.js';

/**
 * Gestão do próprio negócio (FR-CATALOG-006). Sem vínculo de `owner`/`manager` ativo, a resposta é a mesma de um
 * negócio inexistente, para não revelar quem existe.
 */
@Injectable()
export class ManagementService {
  constructor(
    @Inject(ManagementRepository) private readonly repo: ManagementRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async list(
    actor: Actor,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ManagedBusinessSummary>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.pageManaged(actor.userId, limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(
      ({ id, name, slug, role }) => ({ id, name, slug, role: role as BusinessManagerRole }),
    );
  }

  get(actor: Actor, businessId: string): Promise<ManagedBusiness> {
    return this.repo.transaction((tx) => this.load(actor, businessId, tx));
  }

  update(actor: Actor, businessId: string, input: UpdateBusinessRequest): Promise<ManagedBusiness> {
    return this.repo.transaction(async (tx) => {
      const before = await this.load(actor, businessId, tx);
      const slugs = [...new Set(input.quoteCategorySlugs)];
      const found = await this.repo.serviceCategoriesBySlug(slugs, tx);
      if (found.length !== slugs.length) throw unknownQuoteCategory();

      const { name, description, phoneE164 } = input;
      const saved = await this.repo.updatePresentation(
        businessId,
        input.version,
        { name, description, phoneE164 },
        tx,
      );
      if (!saved) throw staleBusiness();
      await this.repo.replaceQuoteCategories(
        businessId,
        found.map((category) => category.id),
        tx,
      );

      const after = await this.load(actor, businessId, tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'user',
          action: 'business_updated',
          targetType: 'business',
          targetId: businessId,
          before,
          after,
        },
        tx,
      );
      return after;
    });
  }

  updateTools(actor: Actor, businessId: string, input: BusinessTools): Promise<ManagedBusiness> {
    return this.repo.transaction(async (tx) => {
      const before = await this.load(actor, businessId, tx);
      await this.repo.updateTools(businessId, input, tx);
      const after = await this.load(actor, businessId, tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'user',
          action: 'business_tools_updated',
          targetType: 'business',
          targetId: businessId,
          before: before.tools,
          after: after.tools,
        },
        tx,
      );
      return after;
    });
  }

  private async load(actor: Actor, businessId: string, tx: DbOrTx): Promise<ManagedBusiness> {
    const row = await this.repo.findManaged(actor.userId, businessId, tx);
    if (!row) throw notFound();
    const categories = await this.repo.quoteCategorySlugs(businessId, tx);
    const { business } = row;
    return {
      id: business.id,
      name: business.name,
      slug: business.slug,
      role: row.role as BusinessManagerRole,
      cityName: row.cityName,
      description: business.description,
      phoneE164: business.phoneE164,
      moderationStatus: business.moderationStatus,
      quoteCategorySlugs: categories.map((category) => category.slug),
      tools: {
        booking: business.bookingEnabled,
        catalog: business.catalogVisible,
        whatsapp: business.whatsappEnabled,
      },
      version: business.version,
    };
  }
}
