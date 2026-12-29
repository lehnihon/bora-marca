import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import { OutboxRepository } from '../notifications/outbox.repository.js';
import { ReviewRepository, type ReviewRow } from './review.repository.js';

const source = (review: ReviewRow) => {
  if (review.appointmentId) return `/appointments/${review.appointmentId}`;
  if (review.serviceRequestId) return `/requests/${review.serviceRequestId}`;
  return `/orders/${review.orderId ?? ''}`;
};

/** Eventos `review.*` pela outbox, sem nota nem texto no aviso. */
@Injectable()
export class ReviewNotices {
  constructor(
    @Inject(ReviewRepository) private readonly repo: ReviewRepository,
    @Inject(OutboxRepository) private readonly outbox: OutboxRepository,
  ) {}

  /** Quem administra o negócio sabe que há avaliação nova. */
  async received(review: ReviewRow, tx: DbOrTx): Promise<void> {
    const facts = await this.repo.noticeFacts(review.businessId, tx);
    if (!facts) return;
    for (const recipientUserId of facts.managers) {
      await this.outbox.append(
        {
          type: 'review.received',
          reviewId: review.id,
          route: `/profiles/${facts.slug}?tab=reviews`,
          recipientUserId,
          businessName: facts.name,
          cityId: facts.cityId,
          version: 0,
        },
        tx,
      );
    }
  }

  /** Só o autor; o aviso leva à contratação, onde estão o motivo e o recurso. */
  async moderated(
    review: ReviewRow,
    outcome: 'hidden' | 'restored' | 'upheld',
    tx: DbOrTx,
  ): Promise<void> {
    const facts = await this.repo.noticeFacts(review.businessId, tx);
    if (!facts) return;
    await this.outbox.append(
      {
        type: 'review.moderation_updated',
        reviewId: review.id,
        outcome,
        route: source(review),
        recipientUserId: review.authorUserId,
        businessName: facts.name,
        cityId: facts.cityId,
        version: { hidden: 1, restored: 2, upheld: 3 }[outcome],
      },
      tx,
    );
  }
}
