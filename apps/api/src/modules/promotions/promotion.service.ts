import { Inject, Injectable } from '@nestjs/common';
import {
  type AdminPromotionReport,
  type CreatePromotion,
  type Promotion,
  PROMOTION_ACTIVE_LIMIT,
  type PromotionDecision,
  type PromotionTransition,
  type PublicPromotion,
  type ReportPromotion,
} from '@bora-marca/contracts';

import { idempotencyKeyReused, notFound } from '../../common/errors.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { BusinessAccess } from '../businesses/management/business-access.js';
import { BusinessGalleryService } from '../businesses/media/business-gallery.service.js';
import { BusinessLogoService } from '../businesses/media/business-logo.service.js';
import { CatalogPhotosService } from '../catalog/photos/catalog-photos.service.js';
import { CreditService } from '../credits/credit.service.js';
import {
  activeLimit,
  alreadyReported,
  notEligible,
  reportClosed,
  transitionNotAllowed,
  unknownCategory,
  unknownItem,
} from './promotion.errors.js';
import { coveredBy } from '../quotes/neighborhood-coverage.js';
import { InvitationRepository } from '../quotes/invitation.repository.js';
import { PromotionRepository, type PromotionRow } from './promotion.repository.js';

const DAY = 86_400_000;

@Injectable()
export class PromotionService {
  constructor(
    @Inject(InvitationRepository) private readonly places: InvitationRepository,
    @Inject(PromotionRepository) private readonly repo: PromotionRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(BusinessLogoService) private readonly logos: BusinessLogoService,
    @Inject(BusinessGalleryService) private readonly gallery: BusinessGalleryService,
    @Inject(CatalogPhotosService) private readonly photos: CatalogPhotosService,
    @Inject(CreditService) private readonly credits: CreditService,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  /** Publica sem aprovação prévia e debita 1 crédito na mesma transação. */
  async publish(
    actor: Actor,
    businessId: string,
    input: CreatePromotion,
    key: string,
  ): Promise<Promotion> {
    const id = await this.repo.transaction(async (tx) => {
      await this.credits.lock(actor.userId, tx);
      await this.access.assertManages(actor, businessId, tx);
      const previous = await this.repo.byKey(actor.userId, key, tx);
      if (previous) {
        if (previous.businessId !== businessId || previous.title !== input.title) {
          throw idempotencyKeyReused();
        }
        return previous.id;
      }
      const held = await this.repo.lockBusiness(businessId, tx);
      if (held?.business.moderationStatus !== 'approved' || held.cityStatus !== 'active') {
        throw notEligible();
      }
      const now = new Date();
      await this.assertRoom(businessId, null, now, tx);
      const link = await this.link(businessId, input, tx);
      const created = await this.repo.insert(
        {
          businessId,
          cityId: held.business.cityId,
          createdByUserId: actor.userId,
          kind: input.kind,
          ...link,
          title: input.title,
          description: input.description,
          offerTerms: input.offerTerms,
          status: 'active',
          startsAt: now,
          endsAt: new Date(now.getTime() + input.durationDays * DAY),
          publishedAt: now,
          idempotencyKey: key,
        },
        tx,
      );
      await this.credits.consume(
        actor.userId,
        { type: 'promotion_publish', promotionPostId: created.id },
        tx,
      );
      return created.id;
    });
    return this.one(businessId, id);
  }

  async mine(actor: Actor, businessId: string): Promise<Promotion[]> {
    await this.access.assertManages(actor, businessId);
    return (await this.repo.ofBusiness(businessId)).map((row) =>
      this.view(row.promotion, row.categoryName),
    );
  }

  async transition(
    actor: Actor,
    businessId: string,
    promotionId: string,
    { action }: PromotionTransition,
  ): Promise<Promotion> {
    await this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      await this.repo.lockBusiness(businessId, tx);
      const row = await this.repo.lock(promotionId, tx);
      if (row?.businessId !== businessId) throw notFound();
      const now = new Date();
      const running = row.endsAt > now;
      if (action === 'pause' && row.status === 'active' && running) {
        await this.repo.update(row, { status: 'paused', pausedAt: now }, tx);
      } else if (action === 'resume' && row.status === 'paused' && running) {
        if (row.moderationHold) throw transitionNotAllowed();
        await this.assertRoom(businessId, row.id, now, tx);
        await this.repo.update(row, { status: 'active', pausedAt: null }, tx);
      } else if (action === 'end' && (row.status === 'active' || row.status === 'paused')) {
        await this.repo.update(row, { status: 'ended', endedAt: now }, tx);
      } else {
        throw transitionNotAllowed();
      }
    });
    return this.one(businessId, promotionId);
  }

  /** Com bairro, filtra antes do corte de 30, para a vitrine não vir vazia por acaso da ordem do dia. */
  async home(citySlug: string, neighborhoodSlug?: string): Promise<PublicPromotion[]> {
    const rows = await this.repo.home(citySlug, new Date());
    if (!neighborhoodSlug) return this.publicViews(rows.slice(0, 30));
    const covering = await this.covering(rows, neighborhoodSlug);
    return this.publicViews(covering.slice(0, 30));
  }

  private async covering<T extends { promotion: { businessId: string; cityId: string } }>(
    rows: T[],
    neighborhoodSlug: string,
  ): Promise<T[]> {
    const [first] = rows;
    if (!first) return [];
    const { cityId } = first.promotion;
    return this.repo.transaction(async (tx) => {
      const neighborhood = await this.places.neighborhood(cityId, neighborhoodSlug, tx);
      if (!neighborhood) throw notFound();
      const ids = [...new Set(rows.map((row) => row.promotion.businessId))];
      const covered = coveredBy(
        ids.map((id) => ({ id })),
        await this.places.areas(ids, tx),
        cityId,
        neighborhood,
      );
      const allowed = new Set(covered.map((item) => item.id));
      return rows.filter((row) => allowed.has(row.promotion.businessId));
    });
  }

  async show(promotionId: string): Promise<PublicPromotion> {
    const row = await this.repo.publicOne(promotionId, new Date());
    const [view] = await this.publicViews(row ? [row] : []);
    if (!view) throw notFound();
    return view;
  }

  async report(actor: Actor, promotionId: string, input: ReportPromotion): Promise<{ id: string }> {
    return this.repo.transaction(async (tx) => {
      if (!(await this.repo.publicOne(promotionId, new Date(), tx))) throw notFound();
      const created = await this.repo.report(
        { promotionPostId: promotionId, reporterUserId: actor.userId, ...input },
        tx,
      );
      if (!created) throw alreadyReported();
      return created;
    });
  }

  async queue(): Promise<AdminPromotionReport[]> {
    return (await this.repo.openReports()).map(({ report, promotion, businessName }) => ({
      id: report.id,
      promotionId: promotion.id,
      businessName,
      title: promotion.title,
      description: promotion.description,
      status: this.status(promotion),
      reason: report.reason,
      details: report.details,
    }));
  }

  async decide(actor: Actor, reportId: string, input: PromotionDecision): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      const report = await this.repo.lockReport(reportId, tx);
      if (!report) throw notFound();
      if (report.status !== 'open' && report.status !== 'under_review') throw reportClosed();
      const row = await this.repo.lock(report.promotionPostId, tx);
      if (!row) throw notFound();
      const now = new Date();
      const closed = {
        resolutionNotes: input.reason,
        reviewedByUserId: actor.userId,
        reviewedAt: now,
      };
      if (input.decision === 'dismiss') {
        await this.repo.closeReports({ id: reportId }, { ...closed, status: 'dismissed' }, tx);
      } else {
        if (input.decision === 'remove') {
          await this.repo.update(
            row,
            {
              status: 'removed',
              removedAt: now,
              removalReason: input.reason,
              removedByUserId: actor.userId,
            },
            tx,
          );
        } else if (row.status === 'active' || row.status === 'paused') {
          await this.repo.update(
            row,
            { status: 'paused', pausedAt: now, moderationHold: true },
            tx,
          );
        } else {
          throw transitionNotAllowed();
        }
        await this.repo.closeReports(
          { promotionPostId: row.id },
          { ...closed, status: 'resolved' },
          tx,
        );
      }
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: `promotion_report_${input.decision}`,
          targetType: 'promotion_post',
          targetId: row.id,
        },
        tx,
      );
    });
    return { id: reportId };
  }

  private async assertRoom(businessId: string, except: string | null, now: Date, tx: DbOrTx) {
    const active = await this.repo.activeCount(businessId, except, now, tx);
    if (active >= PROMOTION_ACTIVE_LIMIT) throw activeLimit();
  }

  private async link(businessId: string, input: CreatePromotion, tx: DbOrTx) {
    if (input.kind === 'custom') {
      const category = await this.repo.category(input.categorySlug, tx);
      if (!category) throw unknownCategory();
      return { categoryId: category.id, itemId: null };
    }
    const item = await this.repo.item(input.itemId, businessId, tx);
    if (!item?.categoryId) throw unknownItem('itemId');
    return { categoryId: item.categoryId, itemId: input.itemId };
  }

  private async one(businessId: string, id: string): Promise<Promotion> {
    const [row] = await this.repo.ofBusiness(businessId, [id]);
    if (!row) throw notFound();
    return this.view(row.promotion, row.categoryName);
  }

  private status(row: PromotionRow): Promotion['status'] {
    if ((row.status === 'active' || row.status === 'paused') && row.endsAt <= new Date()) {
      return 'expired';
    }
    return row.status === 'draft' ? 'paused' : row.status;
  }

  private view(row: PromotionRow, categoryName: string): Promotion {
    const status = this.status(row);
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      offerTerms: row.offerTerms,
      categoryName,
      status,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
      removalReason: row.removalReason,
      canResume: status === 'paused' && !row.moderationHold,
    };
  }

  private async publicViews(
    rows: Awaited<ReturnType<PromotionRepository['home']>>,
  ): Promise<PublicPromotion[]> {
    const logos = await this.logos.urls(rows.map((row) => row.promotion.businessId));
    const images = await this.images(rows, logos);
    return rows.map((row) => ({
      id: row.promotion.id,
      title: row.promotion.title,
      description: row.promotion.description,
      offerTerms: row.promotion.offerTerms,
      businessName: row.businessName,
      businessSlug: row.businessSlug,
      categoryName: row.categoryName,
      cityName: row.cityName,
      logoUrl: logos.get(row.promotion.businessId) ?? null,
      imageUrl: images.get(row.promotion.id) ?? null,
      endsAt: row.promotion.endsAt.toISOString(),
    }));
  }

  /** Foto do item promovido; sem ela, a capa; sem capa, a logo (FR-PROMOTION-002). */
  private async images(
    rows: Awaited<ReturnType<PromotionRepository['home']>>,
    logos: ReadonlyMap<string, string>,
  ): Promise<ReadonlyMap<string, string>> {
    const none = new Map<string, string>();
    const found = new Map<string, string>();
    await Promise.all(
      rows.map(async ({ promotion }) => {
        const { id, businessId, itemId } = promotion;
        const photo = itemId
          ? (await this.photos.forProfile(businessId, none)).get(itemId)?.urls[0]
          : undefined;
        const url =
          photo ?? (await this.gallery.forProfile(businessId, none)).cover ?? logos.get(businessId);
        if (url) found.set(id, url);
      }),
    );
    return found;
  }
}
