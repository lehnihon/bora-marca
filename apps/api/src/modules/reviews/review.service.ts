import { Inject, Injectable } from '@nestjs/common';
import type {
  AdminReviewAppeal,
  AdminReviewReport,
  AppealReview,
  CreateReview,
  OwnReview,
  CursorPageQuery,
  PublicReview,
  ReportReview,
  ReviewContent,
  ReviewDecision,
  ReviewSource,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { fieldInvalid, notFound } from '../../common/errors.js';
import { type PageResult, toPage } from '../../common/page.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import {
  alreadyReported,
  appealClosed,
  alreadyReviewed,
  editWindowClosed,
  notAppealable,
  notReviewable,
  reportClosed,
} from './review.errors.js';
import { ReviewNotices } from './review-notices.js';
import { ReviewRepository, type ReviewRow, type SourceFacts } from './review.repository.js';

const DAY = 86_400_000;
const SUBMIT_DAYS = 30;
const EDIT_DAYS = 7;

/** Só a primeira palavra do nome aparece junto da avaliação. */
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? 'Cliente';

@Injectable()
export class ReviewService {
  constructor(
    @Inject(ReviewRepository) private readonly repo: ReviewRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(ReviewNotices) private readonly notices: ReviewNotices,
  ) {}

  async mine(actor: Actor, type: ReviewSource, sourceId: string): Promise<OwnReview> {
    const source = await this.repo.source(type, sourceId);
    if (source?.customerUserId !== actor.userId) throw notFound();
    const review = await this.repo.bySource(type, sourceId);
    return {
      eligible: !review && (await this.eligible(actor, source)),
      review: review ? this.own(review) : null,
    };
  }

  async create(actor: Actor, input: CreateReview): Promise<OwnReview> {
    const row = await this.repo.transaction(async (tx) => {
      const source = await this.repo.source(input.sourceType, input.sourceId, tx, true);
      if (source?.customerUserId !== actor.userId) throw notFound();
      const previous = await this.repo.bySource(input.sourceType, input.sourceId, tx);
      if (previous) {
        // Reenvio idêntico não é erro; outro conteúdo passa pela edição.
        if (previous.rating === input.rating) return previous;
        throw alreadyReviewed();
      }
      const { businessId } = source;
      if (!businessId || !(await this.eligible(actor, source, tx))) throw notReviewable();
      const inserted = await this.repo.insert(
        {
          authorUserId: actor.userId,
          businessId,
          appointmentId: input.sourceType === 'appointment' ? input.sourceId : null,
          serviceRequestId: input.sourceType === 'service_request' ? input.sourceId : null,
          orderId: input.sourceType === 'order' ? input.sourceId : null,
          rating: input.rating,
          editableUntil: new Date(Date.now() + EDIT_DAYS * DAY),
        },
        tx,
      );
      await this.notices.received(inserted, tx);
      return inserted;
    });
    return { eligible: false, review: this.own(row) };
  }

  async update(actor: Actor, reviewId: string, input: ReviewContent): Promise<OwnReview> {
    const row = await this.repo.transaction(async (tx) => {
      const review = await this.repo.lock(reviewId, tx);
      if (review?.authorUserId !== actor.userId) throw notFound();
      if (!this.editable(review)) throw editWindowClosed();
      if (review.rating === input.rating) return review;
      return this.repo.revise(review, input.rating, tx);
    });
    return { eligible: false, review: this.own(row) };
  }

  async forProfile(slug: string, query: CursorPageQuery): Promise<PageResult<PublicReview>> {
    const business = await this.repo.business(slug);
    if (!business) throw notFound();
    const after = query.cursor ? decodeCursor(query.cursor) : null;
    if (query.cursor && !after) throw fieldInvalid('cursor', 'invalid', 'Cursor inválido.');
    // Uma a mais diz se há próxima página.
    const rows = await this.repo.latest(business.id, query.limit + 1, after);
    return toPage(rows, query.limit, ({ review }) => ({
      at: review.submittedAt,
      id: review.id,
    })).map(({ review, name, displayName }) => ({
      id: review.id,
      rating: review.rating,
      authorName: firstName(displayName ?? name),
      createdAt: review.submittedAt.toISOString(),
    }));
  }

  async report(actor: Actor, reviewId: string, input: ReportReview): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      const review = await this.repo.find(reviewId, tx);
      if (review?.status !== 'published') throw notFound();
      const created = await this.repo.report(
        { reviewId, reporterUserId: actor.userId, reason: input.reason, details: input.details },
        tx,
      );
      if (!created) throw alreadyReported();
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'user',
          action: 'review_reported',
          targetType: 'review',
          targetId: reviewId,
        },
        tx,
      );
    });
    return { id: reviewId };
  }

  /** Um recurso por avaliação, só do autor e só enquanto ocultada. */
  async appeal(actor: Actor, reviewId: string, input: AppealReview): Promise<OwnReview> {
    const row = await this.repo.transaction(async (tx) => {
      const review = await this.repo.lock(reviewId, tx);
      if (review?.authorUserId !== actor.userId) throw notFound();
      // Reenvio idêntico não é erro.
      if (review.appealReason === input.reason) return review;
      if (review.status !== 'hidden' || review.appealedAt) throw notAppealable();
      const updated = await this.repo.appeal(reviewId, input.reason, tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'user',
          action: 'review_appealed',
          targetType: 'review',
          targetId: reviewId,
        },
        tx,
      );
      return updated;
    });
    return { eligible: false, review: this.own(row) };
  }

  async appeals(): Promise<AdminReviewAppeal[]> {
    const rows = await this.repo.pendingAppeals();
    return rows.map(({ review, businessName }) => ({
      reviewId: review.id,
      businessName,
      rating: review.rating,
      moderationReason: review.moderationReason ?? '',
      appealReason: review.appealReason ?? '',
      appealedAt: (review.appealedAt ?? review.submittedAt).toISOString(),
    }));
  }

  /** `approve` restaura a avaliação; `reject` mantém oculta. */
  async decideAppeal(
    actor: Actor,
    reviewId: string,
    input: ReviewDecision,
  ): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      const review = await this.repo.lock(reviewId, tx);
      if (!review?.appealedAt) throw notFound();
      if (review.appealDecidedAt) throw appealClosed();
      const restore = input.decision === 'approve';
      await this.repo.decideAppeal(reviewId, restore, input.reason, tx);
      await this.notices.moderated(review, restore ? 'restored' : 'upheld', tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: restore ? 'review_restored' : 'review_appeal_rejected',
          targetType: 'review',
          targetId: reviewId,
        },
        tx,
      );
    });
    return { id: reviewId };
  }

  async queue(): Promise<AdminReviewReport[]> {
    const rows = await this.repo.openReports();
    return rows.map(({ report, review, businessName }) => ({
      id: report.id,
      businessName,
      reason: report.reason,
      details: report.details,
      rating: review.rating,
      createdAt: report.createdAt.toISOString(),
    }));
  }

  /** `approve` acata a denúncia e oculta; `reject` mantém. A nota nunca é alterada. */
  async decide(actor: Actor, reportId: string, input: ReviewDecision): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      const report = await this.repo.lockReport(reportId, tx);
      if (!report) throw notFound();
      if (report.status !== 'open' && report.status !== 'under_review') throw reportClosed();
      const hide = input.decision === 'approve';
      if (hide) {
        await this.repo.hide(report.reviewId, actor.userId, input.reason, tx);
        const review = await this.repo.find(report.reviewId, tx);
        if (review) await this.notices.moderated(review, 'hidden', tx);
      } else await this.repo.dismiss(reportId, actor.userId, input.reason, tx);
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: hide ? 'review_hidden' : 'review_report_dismissed',
          targetType: 'review',
          targetId: report.reviewId,
        },
        tx,
      );
    });
    return { id: reportId };
  }

  private async eligible(actor: Actor, source: SourceFacts, tx?: DbOrTx): Promise<boolean> {
    return (
      source.businessId !== null &&
      source.status === 'completed' &&
      source.completedAt !== null &&
      source.completedAt.getTime() > Date.now() - SUBMIT_DAYS * DAY &&
      source.disputeOpenedAt === null &&
      // Quem trabalha no negócio não avalia a si mesmo.
      !(await this.repo.isMember(source.businessId, actor.userId, tx))
    );
  }

  private editable(review: ReviewRow): boolean {
    return review.status === 'published' && review.editableUntil > new Date();
  }

  private own(review: ReviewRow): NonNullable<OwnReview['review']> {
    return {
      id: review.id,
      rating: review.rating,
      status: review.status,
      editable: this.editable(review),
      editableUntil: review.editableUntil.toISOString(),
      moderation:
        review.status === 'hidden'
          ? {
              reason: review.moderationReason ?? '',
              appeal: review.appealDecidedAt
                ? 'upheld'
                : review.appealedAt
                  ? 'pending'
                  : 'available',
              decisionReason: review.appealDecisionReason,
            }
          : null,
    };
  }
}
