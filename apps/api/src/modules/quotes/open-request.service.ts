import { Inject, Injectable } from '@nestjs/common';
import type {
  CreateOpenRequest,
  CreateQuote,
  LeadPreference,
  ServiceRequest,
} from '@bora-marca/contracts';

import { idempotencyKeyReused, notFound } from '../../common/errors.js';
import type { DbOrTx } from '../../database/client.js';
import type { Actor } from '../authz/actor.js';
import { CreditService } from '../credits/credit.service.js';
import { evaluateCoverage, type ServiceArea } from '../businesses/location/coverage.js';
import { NotificationPipeline } from '../notifications/notification-pipeline.js';
import { toLocalDateTime, zonedToUtc } from '../scheduling/zoned-time.js';
import { EntitlementService } from '../plans/entitlement.service.js';
import { categoryScope } from './category-scope.js';
import { InvitationRepository, type InvitationRow } from './invitation.repository.js';
import { NEGOTIATING } from './request-lifecycle.js';
import { RequestNotices } from './request-notices.js';
import {
  actionNotAllowed,
  pastDate,
  quoteUnavailable,
  unknownNeighborhoodForRequest,
  unknownRequestCategory,
} from './request.errors.js';
import { RequestRepository, type RequestRow } from './request.repository.js';
import { RequestService } from './request.service.js';

const OPEN_HOURS = 48;
const HOUR = 3_600_000;
type Category = Awaited<ReturnType<InvitationRepository['serviceCategories']>>[number];

/** Pedido aberto por categoria: convites, caixa de oportunidades e propostas dos convidados (TASK-017). */
@Injectable()
export class OpenRequestService {
  constructor(
    @Inject(RequestRepository) private readonly repo: RequestRepository,
    @Inject(InvitationRepository) private readonly invitations: InvitationRepository,
    @Inject(RequestService) private readonly requests: RequestService,
    @Inject(RequestNotices) private readonly notices: RequestNotices,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(CreditService) private readonly credits: CreditService,
  ) {}

  async create(actor: Actor, input: CreateOpenRequest, key: string): Promise<ServiceRequest> {
    const row = await this.repo.transaction(async (tx) => {
      await this.credits.lock(actor.userId, tx);
      const previous = await this.repo.byKey(actor.userId, key, tx);
      if (previous) {
        if (
          previous.requestMode !== 'open_category' ||
          previous.description !== input.description
        ) {
          throw idempotencyKeyReused();
        }
        return previous;
      }
      const city = await this.invitations.city(input.citySlug, tx);
      if (!city) throw notFound();
      const all = await this.invitations.serviceCategories(tx);
      const category = all.find((item) => item.slug === input.categorySlug);
      if (!category) throw unknownRequestCategory();
      const neighborhood = await this.invitations.neighborhood(city.id, input.neighborhoodSlug, tx);
      if (!neighborhood) throw unknownNeighborhoodForRequest();
      const today = toLocalDateTime(new Date(), city.timezone).slice(0, 10);
      if (input.preferredDate && input.preferredDate < today) throw pastDate('preferredDate');

      const customer = await this.repo.customer(actor.userId, tx);
      const created = await this.repo.insert(
        {
          requestMode: 'open_category',
          cityId: city.id,
          customerUserId: actor.userId,
          categoryId: category.id,
          description: input.description,
          urgency: input.urgency,
          contextType: input.context,
          publicAreaLabel: neighborhood.name,
          serviceAddress:
            input.context === 'home_service' && input.addressLine
              ? { line: input.addressLine, district: neighborhood.name }
              : null,
          preferredDate: input.preferredDate,
          preferredTimezone: city.timezone,
          expiresAt: new Date(Date.now() + OPEN_HOURS * HOUR),
          categoryNameSnapshot: category.name,
          customerNameSnapshot: customer?.displayName ?? customer?.name ?? 'Cliente',
          customerPhoneSnapshot: customer?.phone ?? null,
          idempotencyKey: key,
        },
        tx,
      );
      await this.credits.consume(
        actor.userId,
        { type: 'quote_request', serviceRequestId: created.id },
        tx,
      );
      await this.repo.history(
        { serviceRequestId: created.id, toStatus: 'submitted', changedByUserId: actor.userId },
        tx,
      );
      await this.fanOut(created, all, category, neighborhood, tx);
      return created;
    });
    this.pipeline.kick();
    return this.requests.view(row, 'customer');
  }

  async opportunities(actor: Actor, businessId: string): Promise<ServiceRequest[]> {
    await this.assertManages(actor, businessId);
    const rows = await this.invitations.openFor(businessId);
    return this.requests.views(
      rows.map((row) => row.request),
      'provider',
      businessId,
    );
  }

  /** Abrir a oportunidade a marca como vista. */
  async opportunity(actor: Actor, businessId: string, requestId: string): Promise<ServiceRequest> {
    return this.answer(actor, businessId, requestId, async (row, invitation, tx) => {
      if (invitation.status === 'invited') {
        await this.invitations.move(invitation, 'viewed', actor.userId, tx);
      }
      return row;
    });
  }

  quote(
    actor: Actor,
    businessId: string,
    requestId: string,
    input: CreateQuote,
    key: string,
  ): Promise<ServiceRequest> {
    return this.answer(actor, businessId, requestId, async (row, invitation, tx) => {
      if (await this.repo.quoteByKey(row.id, businessId, key, tx)) return row;
      this.assertOpen(row);
      const timezone = row.preferredTimezone;
      const today = toLocalDateTime(new Date(), timezone).slice(0, 10);
      if (input.validUntil < today) throw pastDate('validUntil');
      const proposed = input.proposedStartsAt ? zonedToUtc(input.proposedStartsAt, timezone) : null;
      if (proposed && proposed <= new Date()) throw pastDate('proposedStartsAt');

      const previous = (await this.repo.quotesOf([row.id], tx)).find(
        (quote) => quote.businessId === businessId,
      );
      await this.repo.closeQuotes(row.id, 'superseded', actor.userId, tx, undefined, businessId);
      await this.repo.insertQuote(
        {
          serviceRequestId: row.id,
          businessId,
          createdByUserId: actor.userId,
          quoteVersion: (previous?.quoteVersion ?? 0) + 1,
          amountMinor: input.amountMinor,
          description: input.description,
          conditionsText: input.conditions,
          travelTermsText: input.travelTerms,
          estimatedDurationMinutes: input.durationMinutes,
          proposedStartsAt: proposed,
          validUntil: zonedToUtc(`${input.validUntil}T23:59`, timezone),
          idempotencyKey: key,
        },
        tx,
      );
      await this.invitations.move(invitation, 'quoted', actor.userId, tx);
      const quoted = await this.repo.update(row, { status: 'quoted' }, tx);
      if (row.status !== 'quoted') {
        await this.repo.history(
          {
            serviceRequestId: row.id,
            fromStatus: row.status,
            toStatus: 'quoted',
            changedByUserId: actor.userId,
          },
          tx,
        );
      }
      const names = await this.repo.businessNames([businessId]);
      await this.notices.send('quoted', quoted, [row.customerUserId], tx, {
        businessName: names.get(businessId)?.name ?? '',
      });
      return quoted;
    });
  }

  withdraw(
    actor: Actor,
    businessId: string,
    requestId: string,
    quoteId: string,
  ): Promise<ServiceRequest> {
    return this.answer(actor, businessId, requestId, async (row, invitation, tx) => {
      this.assertOpen(row);
      const closed = await this.repo.closeQuotes(
        row.id,
        'withdrawn',
        actor.userId,
        tx,
        quoteId,
        businessId,
      );
      if (closed === 0) throw quoteUnavailable();
      await this.invitations.move(invitation, 'viewed', actor.userId, tx);
      return this.repo.update(row, {}, tx);
    });
  }

  decline(actor: Actor, businessId: string, requestId: string): Promise<ServiceRequest> {
    return this.answer(actor, businessId, requestId, async (row, invitation, tx) => {
      this.assertOpen(row);
      await this.repo.closeQuotes(row.id, 'withdrawn', actor.userId, tx, undefined, businessId);
      await this.invitations.move(invitation, 'declined', actor.userId, tx);
      return row;
    });
  }

  async preference(actor: Actor, businessId: string, input: LeadPreference) {
    await this.assertManages(actor, businessId);
    const category = (await this.invitations.serviceCategories()).find(
      (item) => item.slug === input.categorySlug,
    );
    if (!category) throw unknownRequestCategory();
    await this.invitations.setPreference(businessId, category.id, input.enabled);
    return input;
  }

  private async fanOut(
    row: RequestRow,
    all: readonly Category[],
    category: Category,
    neighborhood: NonNullable<Awaited<ReturnType<InvitationRepository['neighborhood']>>>,
    tx: DbOrTx,
  ): Promise<void> {
    const { below, above } = categoryScope(all, category.id);
    const found = await this.invitations.eligible(row.cityId, below, above, row.customerUserId, tx);
    const areas = await this.invitations.areas(
      found.map((item) => item.id),
      tx,
    );
    const location = {
      point: {
        latitude: neighborhood.centroidLatitude,
        longitude: neighborhood.centroidLongitude,
      },
      precision: neighborhood.precision,
    };
    const covered = found.filter((business) => {
      const own = areas.flatMap((area): ServiceArea[] => {
        if (area.businessId !== business.id) return [];
        if (area.areaKind === 'municipality') {
          return area.cityId ? [{ kind: 'municipality', cityId: area.cityId }] : [];
        }
        const { centerLatitude: latitude, centerLongitude: longitude, radiusM } = area;
        if (latitude === null || longitude === null || radiusM === null) return [];
        return [{ kind: 'radius', center: { latitude, longitude }, radiusM }];
      });
      // Quem não declarou área atende no próprio local e não é filtrado.
      return (
        own.length === 0 ||
        evaluateCoverage(own, { cityId: row.cityId, location }) !== 'not_covered'
      );
    });
    // Onda materializada agora: quem tem plano profissional recebe antes; sem ninguém, todos já recebem.
    const { priority, delayMs } = await this.entitlements.quoteLead(covered.map((item) => item.id));
    const now = new Date();
    const later = new Date(now.getTime() + delayMs);
    const waits = (id: string) => priority.size > 0 && !priority.has(id);
    await this.invitations.invite(
      row.id,
      covered.map((item) => ({
        businessId: item.id,
        wave: priority.has(item.id) ? 'priority' : 'standard',
        status: waits(item.id) ? 'scheduled' : 'invited',
        availableAt: waits(item.id) ? later : now,
      })),
      tx,
    );
    for (const business of covered.filter((item) => !waits(item.id))) {
      await this.notices.send('invited', row, await this.repo.managerIds(business.id, tx), tx, {
        businessName: business.name,
        inviteeBusinessId: business.id,
      });
    }
  }

  private assertOpen(row: RequestRow): void {
    if (!NEGOTIATING.includes(row.status) || row.expiresAt <= new Date()) throw actionNotAllowed();
  }

  private async assertManages(actor: Actor, businessId: string, tx?: DbOrTx): Promise<void> {
    if (!(await this.repo.managerIds(businessId, tx)).includes(actor.userId)) throw notFound();
  }

  /** Só o convidado com convite em aberto; quem não foi escolhido perde o acesso no aceite. */
  private async answer(
    actor: Actor,
    businessId: string,
    requestId: string,
    work: (row: RequestRow, invitation: InvitationRow, tx: DbOrTx) => Promise<RequestRow>,
  ): Promise<ServiceRequest> {
    const row = await this.repo.transaction(async (tx) => {
      await this.assertManages(actor, businessId, tx);
      const found = await this.repo.lock(requestId, tx);
      const invitation = found && (await this.invitations.find(requestId, businessId, tx));
      if (!found || !invitation || !['invited', 'viewed', 'quoted'].includes(invitation.status)) {
        throw notFound();
      }
      return work(found, invitation, tx);
    });
    this.pipeline.kick();
    return this.requests.view(row, 'provider', businessId);
  }
}
