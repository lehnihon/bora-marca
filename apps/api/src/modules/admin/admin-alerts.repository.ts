import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, inArray, isNotNull, isNull } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import {
  businessClaims,
  notificationDeliveries,
  privacyRequests,
  promotionReports,
  reviewReports,
  reviews,
} from '../../database/schema/index.js';
import { DisputeRepository } from '../disputes/dispute.repository.js';

const OPEN_REPORT = ['open', 'under_review'] as const;
const OPEN_PRIVACY = ['received', 'in_review', 'awaiting_requester'] as const;

/** Contagens das filas do backoffice. Só números: nada de conteúdo, contato ou identificador. */
@Injectable()
export class AdminAlertsRepository {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(DisputeRepository) private readonly disputes: DisputeRepository,
  ) {}

  async claims(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(businessClaims)
      .where(eq(businessClaims.status, 'pending_manual_review'));
    return row?.total ?? 0;
  }

  async profileRequests(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(privacyRequests)
      .where(
        and(
          inArray(privacyRequests.status, [...OPEN_PRIVACY]),
          inArray(privacyRequests.requestType, ['correction', 'public_source_opt_out']),
        ),
      );
    return row?.total ?? 0;
  }

  async reviewReports(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(reviewReports)
      .where(inArray(reviewReports.status, [...OPEN_REPORT]));
    const [appeals] = await this.db
      .select({ total: count() })
      .from(reviews)
      .where(and(isNotNull(reviews.appealedAt), isNull(reviews.appealDecidedAt)));
    // Recursos são decididos na mesma tela das denúncias.
    return (row?.total ?? 0) + (appeals?.total ?? 0);
  }

  async promotionReports(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(promotionReports)
      .where(inArray(promotionReports.status, [...OPEN_REPORT]));
    return row?.total ?? 0;
  }

  async openDisputes(): Promise<number> {
    return (await this.disputes.open()).length;
  }

  async failedDeliveries(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(notificationDeliveries)
      .where(eq(notificationDeliveries.status, 'failed'));
    return row?.total ?? 0;
  }
}
