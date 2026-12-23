import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  appointments,
  cities,
  notifications,
  quotes,
  reviews,
  serviceRequests,
  subscriptions,
} from '../../database/schema/index.js';

/** Consultas da rotina de avisos por tempo; cada uma olha só a janela que pode ter algo a avisar. */
@Injectable()
export class FollowUpRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Quais identidades de aviso já existem, para não refazer o trabalho a cada passada. */
  async sent(keys: readonly string[]): Promise<Set<string>> {
    if (keys.length === 0) return new Set();
    const rows = await this.db
      .select({ key: notifications.deduplicationKey })
      .from(notifications)
      .where(inArray(notifications.deduplicationKey, [...keys]));
    return new Set(rows.map((row) => row.key));
  }

  completedAppointments(from: Date, to: Date) {
    return this.db
      .select({
        id: appointments.id,
        customerUserId: appointments.customerUserId,
        businessName: appointments.businessNameSnapshot,
        cityId: appointments.cityId,
      })
      .from(appointments)
      .leftJoin(reviews, eq(reviews.appointmentId, appointments.id))
      .where(
        and(
          eq(appointments.status, 'completed'),
          gt(appointments.completedAt, from),
          lte(appointments.completedAt, to),
          isNull(reviews.id),
        ),
      );
  }

  completedRequests(from: Date, to: Date) {
    return this.db
      .select({
        id: serviceRequests.id,
        customerUserId: serviceRequests.customerUserId,
        businessName: serviceRequests.businessNameSnapshot,
        cityId: serviceRequests.cityId,
      })
      .from(serviceRequests)
      .leftJoin(reviews, eq(reviews.serviceRequestId, serviceRequests.id))
      .where(
        and(
          eq(serviceRequests.status, 'completed'),
          gt(serviceRequests.completedAt, from),
          lte(serviceRequests.completedAt, to),
          isNull(reviews.id),
        ),
      );
  }

  /** Horário que já acabou e continua aberto. */
  unclosedAppointments(from: Date, to: Date) {
    return this.db
      .select()
      .from(appointments)
      .where(
        and(
          inArray(appointments.status, ['confirmed', 'on_the_way', 'in_progress']),
          gt(appointments.endsAt, from),
          lte(appointments.endsAt, to),
        ),
      );
  }

  upcomingAppointments(from: Date, to: Date) {
    return this.db
      .select()
      .from(appointments)
      .where(
        and(
          inArray(appointments.status, ['confirmed', 'on_the_way']),
          gt(appointments.startsAt, from),
          lte(appointments.startsAt, to),
        ),
      )
      .orderBy(appointments.startsAt);
  }

  /** Propostas aceitas com data combinada dentro da janela. */
  agreedQuotes(from: Date, to: Date) {
    return this.db
      .select({
        requestId: serviceRequests.id,
        customerUserId: serviceRequests.customerUserId,
        businessId: quotes.businessId,
        businessName: serviceRequests.businessNameSnapshot,
        categoryName: serviceRequests.categoryNameSnapshot,
        cityId: serviceRequests.cityId,
        timezone: cities.timezone,
        startsAt: quotes.proposedStartsAt,
        acceptedAt: quotes.updatedAt,
      })
      .from(serviceRequests)
      .innerJoin(quotes, eq(quotes.id, serviceRequests.acceptedQuoteId))
      .innerJoin(cities, eq(cities.id, serviceRequests.cityId))
      .where(
        and(
          inArray(serviceRequests.status, ['accepted', 'in_progress']),
          gt(quotes.proposedStartsAt, from),
          lte(quotes.proposedStartsAt, to),
        ),
      );
  }

  /** Planos que acabam na janela e não se renovam sozinhos. */
  endingSubscriptions(from: Date, to: Date) {
    return this.db
      .select({
        id: subscriptions.id,
        userId: subscriptions.userId,
        endsAt: subscriptions.currentPeriodEnd,
      })
      .from(subscriptions)
      .where(
        and(
          inArray(subscriptions.status, ['active', 'trialing', 'comped']),
          gt(subscriptions.currentPeriodEnd, from),
          lte(subscriptions.currentPeriodEnd, to),
          or(
            isNotNull(subscriptions.cancelRequestedAt),
            isNull(subscriptions.providerSubscriptionId),
          ),
          sql`${subscriptions.source} <> 'free_default'`,
        ),
      );
  }
}
