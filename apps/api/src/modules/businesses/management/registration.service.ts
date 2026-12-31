import { randomUUID } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import type {
  AdminBusiness,
  BusinessSuggestionQuery,
  BusinessSuggestions,
  CreateBusinessRequest,
  ManagedBusiness,
  ReviewDecision,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { notFound } from '../../../common/errors.js';
import { type PageResult, toPage } from '../../../common/page.js';
import { EntitlementService } from '../../plans/entitlement.service.js';
import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { NotificationPipeline } from '../../notifications/notification-pipeline.js';
import { OutboxRepository } from '../../notifications/outbox.repository.js';
import { invalidCursor } from '../location/neighborhoods.errors.js';
import { NeighborhoodsRepository } from '../location/neighborhoods.repository.js';
import { slugify } from '../location/slugify.js';
import {
  alreadyDecided,
  pendingBusinessExists,
  unknownCity,
  unknownNeighborhood,
  unknownQuoteCategory,
} from './management.errors.js';
import { ManagementRepository } from './management.repository.js';
import { ManagementService } from './management.service.js';
import { RegistrationRepository } from './registration.repository.js';

type ReviewRow = NonNullable<Awaited<ReturnType<RegistrationRepository['review']>>>;

const toAdminBusiness = (row: ReviewRow, categoryNames: string[]): AdminBusiness => ({
  id: row.business.id,
  name: row.business.name,
  cityName: row.cityName,
  neighborhoodName: row.neighborhoodName,
  phoneE164: row.business.phoneE164,
  ownerName: row.ownerName,
  ownerEmail: row.ownerEmail,
  categoryNames,
  moderationStatus: row.business.moderationStatus,
  createdAt: row.business.createdAt.toISOString(),
});

/** Perfil criado do zero pelo profissional e a aprovação que o publica (ADR 0026). */
@Injectable()
export class RegistrationService {
  constructor(
    @Inject(RegistrationRepository) private readonly repo: RegistrationRepository,
    @Inject(ManagementRepository) private readonly management: ManagementRepository,
    @Inject(ManagementService) private readonly businesses: ManagementService,
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(OutboxRepository) private readonly outbox: OutboxRepository,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
    @Inject(EntitlementService) private readonly plans: EntitlementService,
  ) {}

  async suggestions(query: BusinessSuggestionQuery): Promise<BusinessSuggestions> {
    const city = await this.repo.activeCity(query.citySlug);
    if (!city) throw unknownCity();
    return { items: await this.repo.similar(city.id, query.name) };
  }

  async create(actor: Actor, input: CreateBusinessRequest): Promise<ManagedBusiness> {
    const id = await this.repo.transaction(async (tx) => {
      await this.repo.lockOwner(actor.userId, tx);
      if (await this.repo.hasPending(actor.userId, tx)) throw pendingBusinessExists();
      await this.plans.assertCanAddBusiness(actor.userId, tx);
      const city = await this.repo.activeCity(input.citySlug, tx);
      if (!city) throw unknownCity();
      const neighborhood = await this.neighborhoods.findActive(city.id, input.neighborhoodSlug);
      if (!neighborhood) throw unknownNeighborhood();
      const slugs = [...new Set(input.quoteCategorySlugs)];
      const found = await this.management.serviceCategoriesBySlug(slugs, tx);
      if (found.length !== slugs.length) throw unknownQuoteCategory();

      const base = slugify(input.name) || 'negocio';
      const slug = (await this.repo.slugTaken(base, tx))
        ? `${base}-${randomUUID().slice(0, 8)}`
        : base;
      const businessId = await this.repo.create(
        {
          cityId: city.id,
          slug,
          name: input.name,
          phoneE164: input.phoneE164,
          ownerUserId: actor.userId,
          categoryIds: found.map((category) => category.id),
          latitude: neighborhood.centroidLatitude,
          longitude: neighborhood.centroidLongitude,
          district: neighborhood.name,
        },
        tx,
      );
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'user',
          action: 'business_registered',
          targetType: 'business',
          targetId: businessId,
          after: { name: input.name, citySlug: input.citySlug },
        },
        tx,
      );
      return businessId;
    });
    return this.businesses.get(actor, id);
  }

  async queue(limit: number, cursor: string | undefined): Promise<PageResult<AdminBusiness>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.queue(limit, after);
    const names = await this.repo.categoryNames(rows.map((row) => row.business.id));
    return toPage(rows, limit, (row) => ({
      at: row.business.createdAt,
      id: row.business.id,
    })).map((row) =>
      toAdminBusiness(
        row,
        names.filter((item) => item.businessId === row.business.id).map((item) => item.name),
      ),
    );
  }

  async decide(actor: Actor, businessId: string, input: ReviewDecision): Promise<AdminBusiness> {
    const status = input.decision === 'approve' ? 'approved' : 'rejected';
    const decided = await this.repo.transaction(async (tx) => {
      const row = await this.repo.review(businessId, tx);
      if (!row) throw notFound();
      if (row.ownerUserId === actor.userId) throw alreadyDecided();
      if (!(await this.repo.decide(businessId, status, tx))) throw alreadyDecided();
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: `business_${status}`,
          targetType: 'business',
          targetId: businessId,
          before: { moderationStatus: 'pending' },
          after: { moderationStatus: status },
          reason: input.reason,
        },
        tx,
      );
      await this.outbox.append(
        {
          type: `business.${status}`,
          businessId,
          recipientUserId: row.ownerUserId,
          businessName: row.business.name,
          cityId: row.business.cityId,
        },
        tx,
      );
      const names = await this.repo.categoryNames([businessId], tx);
      return toAdminBusiness(
        { ...row, business: { ...row.business, moderationStatus: status } },
        names.map((item) => item.name),
      );
    });
    this.pipeline.kick();
    return decided;
  }
}
