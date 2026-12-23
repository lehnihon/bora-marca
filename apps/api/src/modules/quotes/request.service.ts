import { Inject, Injectable } from '@nestjs/common';
import type {
  AcceptQuote,
  CreateQuote,
  CreateServiceRequest,
  RequestAction,
  RequestOptions,
  RequestTransition,
  ServiceRequest,
} from '@bora-marca/contracts';

import { idempotencyKeyReused, notFound } from '../../common/errors.js';
import type { DbOrTx } from '../../database/client.js';
import type { Actor } from '../authz/actor.js';
import { CustomerPhotos } from '../users/customer-photos.js';
import { CreditService } from '../credits/credit.service.js';
import { NotificationPipeline } from '../notifications/notification-pipeline.js';
import { toLocalDateTime, zonedToUtc } from '../scheduling/zoned-time.js';
import { TrackingSessions } from '../tracking/tracking-sessions.js';
import { InvitationRepository } from './invitation.repository.js';
import { actionsFor, NEGOTIATING } from './request-lifecycle.js';
import { RequestNotices } from './request-notices.js';
import {
  actionNotAllowed,
  notTakingRequests,
  pastDate,
  quoteUnavailable,
  reasonRequired,
  unknownRequestCategory,
  unknownRequestService,
} from './request.errors.js';
import { type QuoteRow, RequestRepository, type RequestRow } from './request.repository.js';

type Role = 'customer' | 'provider';

/** Pedido sem contratação vence depois disto. */
const OPEN_DAYS = 14;
const DAY = 86_400_000;

@Injectable()
export class RequestService {
  constructor(
    @Inject(CustomerPhotos) private readonly photos: CustomerPhotos,
    @Inject(TrackingSessions) private readonly tracking: TrackingSessions,
    @Inject(RequestRepository) private readonly repo: RequestRepository,
    @Inject(InvitationRepository) private readonly invitations: InvitationRepository,
    @Inject(RequestNotices) private readonly notices: RequestNotices,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
    @Inject(CreditService) private readonly credits: CreditService,
  ) {}

  async options(actor: Actor, slug: string): Promise<RequestOptions> {
    const { business } = await this.open(actor, slug);
    const offered = await this.repo.offered(business.id);
    const slugs = new Map(offered.categories.map((item) => [item.id, item.slug]));
    return {
      businessName: business.name,
      businessSlug: business.slug,
      categories: offered.categories.map(({ slug: value, name }) => ({ slug: value, name })),
      items: offered.items.flatMap((service) => {
        const categorySlug = slugs.get(service.categoryId);
        return categorySlug ? [{ id: service.id, name: service.name, categorySlug }] : [];
      }),
    };
  }

  async create(actor: Actor, input: CreateServiceRequest, key: string): Promise<ServiceRequest> {
    const row = await this.repo.transaction(async (tx) => {
      const { business, timezone } = await this.open(actor, input.businessSlug, tx);
      await this.credits.lock(actor.userId, tx);
      const previous = await this.repo.byKey(actor.userId, key, tx);
      if (previous) {
        if (previous.businessId !== business.id || previous.description !== input.description) {
          throw idempotencyKeyReused();
        }
        return previous;
      }

      const offered = await this.repo.offered(business.id, tx);
      const category = offered.categories.find((item) => item.slug === input.categorySlug);
      if (!category) throw unknownRequestCategory();
      const service = input.itemId
        ? offered.items.find((item) => item.id === input.itemId && item.categoryId === category.id)
        : undefined;
      if (input.itemId && !service) throw unknownRequestService();
      this.assertNotPast(input.preferredDate, 'preferredDate', timezone);

      const customer = await this.repo.customer(actor.userId, tx);
      const created = await this.repo.insert(
        {
          cityId: business.cityId,
          customerUserId: actor.userId,
          businessId: business.id,
          categoryId: category.id,
          itemId: service?.id ?? null,
          description: input.description,
          urgency: input.urgency,
          contextType: input.context,
          serviceAddress: input.context === 'general' ? null : input.address,
          destinationAddress: input.context === 'ride_like' ? input.destination : null,
          preferredDate: input.preferredDate,
          preferredTimezone: timezone,
          expiresAt: new Date(Date.now() + OPEN_DAYS * DAY),
          businessNameSnapshot: business.name,
          categoryNameSnapshot: category.name,
          itemNameSnapshot: service?.name ?? null,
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
      await this.notices.send('created', created, await this.repo.managerIds(business.id, tx), tx);
      return created;
    });
    this.pipeline.kick();
    return this.view(row, 'customer');
  }

  async mine(actor: Actor): Promise<ServiceRequest[]> {
    return this.views(await this.repo.mine(actor.userId), 'customer');
  }

  async inbox(actor: Actor, businessId: string): Promise<ServiceRequest[]> {
    if (!(await this.repo.managerIds(businessId)).includes(actor.userId)) throw notFound();
    return this.views(await this.repo.forBusiness(businessId), 'provider');
  }

  /** Abrir o pedido como negócio o marca como visto. */
  async get(actor: Actor, requestId: string): Promise<ServiceRequest> {
    const { row, role } = await this.repo.transaction(async (tx) => {
      const found = await this.participant(actor, requestId, tx);
      if (found.role === 'provider' && found.row.status === 'submitted') {
        const viewed = await this.move(found.row, 'viewed', actor, {}, tx);
        return { row: viewed, role: found.role };
      }
      return found;
    });
    return this.view(row, role);
  }

  async quote(
    actor: Actor,
    requestId: string,
    input: CreateQuote,
    key: string,
  ): Promise<ServiceRequest> {
    return this.change(actor, requestId, 'provider', async (row, tx) => {
      // Reenvio da mesma proposta não cria versão nova.
      const businessId = assigned(row);
      if (await this.repo.quoteByKey(row.id, businessId, key, tx)) return row;
      await this.assertAllowed(row, 'provider', 'quote', tx);
      const timezone = row.preferredTimezone;
      this.assertNotPast(input.validUntil, 'validUntil', timezone);
      const proposed = input.proposedStartsAt ? zonedToUtc(input.proposedStartsAt, timezone) : null;
      if (proposed && proposed <= new Date()) throw pastDate('proposedStartsAt');

      const previous = await this.repo.quotesOf([row.id], tx);
      await this.repo.closeQuotes(row.id, 'superseded', actor.userId, tx);
      await this.repo.insertQuote(
        {
          serviceRequestId: row.id,
          businessId,
          createdByUserId: actor.userId,
          quoteVersion: (previous[0]?.quoteVersion ?? 0) + 1,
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
      const quoted = await this.move(row, 'quoted', actor, {}, tx);
      await this.notices.send('quoted', quoted, [row.customerUserId], tx);
      return quoted;
    });
  }

  /** Aceite único: repetir o mesmo aceite devolve o pedido; aceitar outra versão é conflito. */
  accept(
    actor: Actor,
    requestId: string,
    quoteId: string,
    input: AcceptQuote,
  ): Promise<ServiceRequest> {
    return this.change(actor, requestId, 'customer', async (row, tx) => {
      if (row.acceptedQuoteId === quoteId) return row;
      if (!NEGOTIATING.includes(row.status)) throw actionNotAllowed();
      const chosen = (await this.repo.quotesOf([row.id], tx)).find((item) => item.id === quoteId);
      if (!chosen || chosen.status !== 'sent' || chosen.validUntil <= new Date()) {
        throw quoteUnavailable();
      }
      const losers = (await this.repo.quotesOf([row.id], tx)).filter(
        (item) => item.status === 'sent' && item.id !== quoteId,
      );
      await this.repo.closeQuotes(row.id, 'accepted', actor.userId, tx, quoteId);
      await this.repo.closeQuotes(row.id, 'rejected', actor.userId, tx);
      const names = await this.repo.businessNames([chosen.businessId]);
      const accepted = await this.move(
        row,
        'accepted',
        actor,
        {
          acceptedQuoteId: quoteId,
          paymentMethod: input.paymentMethod,
          // No pedido aberto, é aqui que o negócio passa a participar.
          businessId: chosen.businessId,
          businessNameSnapshot:
            row.businessNameSnapshot ?? names.get(chosen.businessId)?.name ?? null,
        },
        tx,
      );
      await this.invitations.close(row.id, 'cancelled', actor.userId, tx, chosen.businessId);
      await this.notices.send(
        'accepted',
        accepted,
        await this.repo.managerIds(chosen.businessId, tx),
        tx,
      );
      const loserNames = await this.repo.businessNames(losers.map((item) => item.businessId));
      for (const loser of losers) {
        await this.notices.send(
          'not_selected',
          accepted,
          await this.repo.managerIds(loser.businessId, tx),
          tx,
          {
            businessName: loserNames.get(loser.businessId)?.name ?? 'Sua proposta',
            inviteeBusinessId: loser.businessId,
          },
        );
      }
      return accepted;
    });
  }

  withdraw(actor: Actor, requestId: string, quoteId: string): Promise<ServiceRequest> {
    return this.change(actor, requestId, 'provider', async (row, tx) => {
      await this.assertAllowed(row, 'provider', 'withdraw', tx);
      const closed = await this.repo.closeQuotes(row.id, 'withdrawn', actor.userId, tx, quoteId);
      if (closed === 0) throw quoteUnavailable();
      return this.repo.update(row, {}, tx);
    });
  }

  async transition(
    actor: Actor,
    requestId: string,
    input: RequestTransition,
  ): Promise<ServiceRequest> {
    return this.change(actor, requestId, null, async (row, tx, role) => {
      const { action, reason, trackingConsentVersion } = input;
      const source = { serviceRequestId: row.id };
      await this.assertAllowed(row, role, action, tx);
      if ((action === 'decline' || action === 'cancel') && !reason) throw reasonRequired();
      const other = role === 'customer' ? await this.providers(row, tx) : [row.customerUserId];

      switch (action) {
        case 'decline':
        case 'cancel': {
          const status = action === 'decline' ? 'declined' : 'cancelled';
          await this.repo.closeQuotes(row.id, 'rejected', actor.userId, tx);
          const closed = await this.move(row, status, actor, { statusReason: reason }, tx);
          await this.invitations.close(row.id, 'cancelled', actor.userId, tx);
          await this.tracking.close(source, 'cancelled', tx);
          await this.notices.send(status, closed, other, tx);
          return closed;
        }
        case 'on_the_way': {
          const moving = await this.repo.update(row, { onTheWayAt: new Date() }, tx);
          if (trackingConsentVersion) {
            await this.tracking.start(source, actor.userId, trackingConsentVersion, tx);
          }
          await this.notices.send('on_the_way', moving, other, tx);
          return moving;
        }
        case 'arrive':
          await this.tracking.arrive(source, tx);
          return this.repo.update(row, { arrivedAt: new Date() }, tx);
        case 'start': {
          const started = await this.move(row, 'in_progress', actor, {}, tx);
          await this.tracking.close(source, 'arrived', tx);
          await this.notices.send('started', started, other, tx);
          return started;
        }
        case 'complete': {
          const done = await this.move(row, 'completed', actor, { completedAt: new Date() }, tx);
          await this.tracking.close(source, 'completed', tx);
          await this.notices.send('completed', done, other, tx);
          return done;
        }
      }
    });
  }

  /** Declaração do cliente; a Bora Marca não confere nem processa pagamento. */
  reportPayment(actor: Actor, requestId: string): Promise<ServiceRequest> {
    return this.change(actor, requestId, 'customer', async (row, tx) => {
      if (row.paymentStatus === 'reported_paid') return row;
      await this.assertAllowed(row, 'customer', 'report_paid', tx);
      return this.repo.update(row, { paymentStatus: 'reported_paid' }, tx);
    });
  }

  dispute(actor: Actor, requestId: string, reason: string): Promise<ServiceRequest> {
    return this.change(actor, requestId, null, async (row, tx, role) => {
      await this.assertAllowed(row, role, 'dispute', tx);
      const disputed = await this.repo.update(
        row,
        {
          disputeReason: reason,
          disputeOpenedByUserId: actor.userId,
          disputeOpenedAt: new Date(),
        },
        tx,
      );
      const other = role === 'customer' ? await this.providers(row, tx) : [row.customerUserId];
      await this.notices.send('disputed', disputed, other, tx);
      return disputed;
    });
  }

  /** Quem atende: o negócio do pedido ou, se aberto e sem escolha, quem já propôs. */
  private async providers(row: RequestRow, tx: DbOrTx): Promise<string[]> {
    const ids = row.businessId
      ? [row.businessId]
      : (await this.repo.quotesOf([row.id], tx)).map((quote) => quote.businessId);
    const managers = await Promise.all([...new Set(ids)].map((id) => this.repo.managerIds(id, tx)));
    return managers.flat();
  }

  private async open(actor: Actor, slug: string, tx?: DbOrTx) {
    const found = await this.repo.openBusiness(slug, tx);
    if (!found) throw notFound();
    // Quem administra o negócio não pede orçamento a si mesmo.
    const managers = await this.repo.managerIds(found.business.id, tx);
    if (managers.includes(actor.userId)) throw notTakingRequests();
    return found;
  }

  /** Cliente do pedido ou `owner`/`manager` do negócio; para os demais ele não existe. */
  private async participant(actor: Actor, requestId: string, tx: DbOrTx) {
    const row = await this.repo.lock(requestId, tx);
    if (!row) throw notFound();
    if (row.customerUserId === actor.userId) return { row, role: 'customer' as Role };
    // Pedido aberto sem escolha: o profissional entra só pelas rotas de oportunidade.
    if (!row.businessId) throw notFound();
    const managers = await this.repo.managerIds(row.businessId, tx);
    if (!managers.includes(actor.userId)) throw notFound();
    return { row, role: 'provider' as Role };
  }

  private async change(
    actor: Actor,
    requestId: string,
    only: Role | null,
    work: (row: RequestRow, tx: DbOrTx, role: Role) => Promise<RequestRow>,
  ): Promise<ServiceRequest> {
    const result = await this.repo.transaction(async (tx) => {
      const { row, role } = await this.participant(actor, requestId, tx);
      if (only && role !== only) throw actionNotAllowed();
      return { row: await work(row, tx, role), role };
    });
    this.pipeline.kick();
    return this.view(result.row, result.role);
  }

  private async move(
    row: RequestRow,
    status: RequestRow['status'],
    actor: Actor,
    changes: Partial<RequestRow>,
    tx: DbOrTx,
  ): Promise<RequestRow> {
    const moved = await this.repo.update(row, { ...changes, status }, tx);
    if (status !== row.status) {
      await this.repo.history(
        {
          serviceRequestId: row.id,
          fromStatus: row.status,
          toStatus: status,
          changedByUserId: actor.userId,
          reason: changes.statusReason ?? null,
        },
        tx,
      );
    }
    return moved;
  }

  private async assertAllowed(row: RequestRow, role: Role, action: RequestAction, tx: DbOrTx) {
    const quotes = await this.repo.quotesOf([row.id], tx);
    if (!this.actions(row, role, quotes).includes(action)) throw actionNotAllowed();
  }

  private assertNotPast(date: string | null, path: string, timezone: string): void {
    if (date && date < toLocalDateTime(new Date(), timezone).slice(0, 10)) throw pastDate(path);
  }

  actions(row: RequestRow, role: Role, quotes: readonly QuoteRow[]): RequestAction[] {
    return actionsFor(role, {
      status: row.status,
      context: row.contextType,
      onTheWay: row.onTheWayAt !== null,
      arrived: row.arrivedAt !== null,
      hasOpenQuote: quotes.some((q) => q.status === 'sent' && q.validUntil > new Date()),
      paymentPending: row.paymentStatus === 'pending',
      disputed: row.disputeOpenedAt !== null,
    });
  }

  async view(row: RequestRow, role: Role, asBusinessId?: string): Promise<ServiceRequest> {
    const [view] = await this.views([row], role, asBusinessId);
    if (!view) throw notFound();
    return view;
  }

  /** `asBusinessId` é a visão de um convidado: só as próprias propostas e nenhum dado pessoal. */
  async views(
    rows: readonly RequestRow[],
    role: Role,
    asBusinessId?: string,
  ): Promise<ServiceRequest[]> {
    const all = await this.repo.quotesOf(rows.map((row) => row.id));
    const names = await this.repo.businessNames([
      ...new Set([
        ...all.map((quote) => quote.businessId),
        ...rows.flatMap((row) => row.businessId ?? []),
      ]),
    ]);
    const slugs = await this.repo.categorySlugs([...new Set(rows.map((row) => row.categoryId))]);
    // Só o cliente vê o estado da liberação, e apenas no pedido aberto.
    const releases =
      role === 'customer' && asBusinessId === undefined
        ? await this.invitations.releases(
            rows.filter((row) => row.requestMode === 'open_category').map((row) => row.id),
          )
        : new Map<string, Date | null>();
    // A foto do cliente só chega ao negócio escolhido, depois do aceite (ADR 0023).
    const mayShowPhoto = (row: RequestRow) =>
      role === 'provider' &&
      row.acceptedQuoteId !== null &&
      row.status !== 'cancelled' &&
      (asBusinessId === undefined || row.businessId === asBusinessId);
    const photos = await this.photos.urls(
      rows.filter(mayShowPhoto).map((row) => row.customerUserId),
    );
    return rows.map((row) => {
      const invited = asBusinessId !== undefined && row.businessId !== asBusinessId;
      const own = all.filter(
        (quote) =>
          quote.serviceRequestId === row.id && (!invited || quote.businessId === asBusinessId),
      );
      const hired = row.acceptedQuoteId !== null;
      // Antes do aceite o negócio vê só o bairro; rua, número e telefone vêm depois (FR-REQUEST-001).
      const reveal = role === 'customer' || (!invited && hired && row.status !== 'cancelled');
      const business = row.businessId ? names.get(row.businessId) : undefined;
      // O convidado não descobre se um concorrente já respondeu.
      const status =
        invited && NEGOTIATING.includes(row.status)
          ? own.length > 0
            ? ('quoted' as const)
            : ('viewed' as const)
          : row.status;
      return {
        id: row.id,
        role,
        status,
        mode: row.requestMode,
        businessName: row.businessNameSnapshot,
        businessSlug: business?.slug ?? null,
        categorySlug: slugs.get(row.categoryId) ?? '',
        categoryName: row.categoryNameSnapshot,
        itemName: row.itemNameSnapshot,
        customerName: invited ? initials(row.customerNameSnapshot) : row.customerNameSnapshot,
        customerPhone: reveal ? row.customerPhoneSnapshot : null,
        customerPhotoUrl: mayShowPhoto(row) ? (photos.get(row.customerUserId) ?? null) : null,
        description: row.description,
        urgency: row.urgency,
        context: row.contextType,
        district: row.serviceAddress?.district ?? row.publicAreaLabel,
        address: reveal ? (row.serviceAddress?.line ?? null) : null,
        destination:
          reveal && row.destinationAddress
            ? `${row.destinationAddress.line}, ${row.destinationAddress.district}`
            : null,
        preferredDate: row.preferredDate,
        timezone: row.preferredTimezone,
        quotes: own.map((quote) => ({
          id: quote.id,
          businessName: names.get(quote.businessId)?.name ?? '',
          version: quote.quoteVersion,
          status: quote.status,
          amountMinor: quote.amountMinor,
          currency: quote.currency,
          description: quote.description,
          conditions: quote.conditionsText,
          travelTerms: quote.travelTermsText,
          durationMinutes: quote.estimatedDurationMinutes,
          proposedStartsAt: quote.proposedStartsAt?.toISOString() ?? null,
          validUntil: quote.validUntil.toISOString(),
          createdAt: quote.createdAt.toISOString(),
        })),
        acceptedQuoteId: invited ? null : row.acceptedQuoteId,
        paymentMethod: invited ? null : row.paymentMethod,
        paymentStatus: row.paymentStatus,
        onTheWayAt: row.onTheWayAt?.toISOString() ?? null,
        arrivedAt: row.arrivedAt?.toISOString() ?? null,
        statusReason: row.statusReason,
        disputed: row.disputeOpenedAt !== null,
        inviteWave: releases.has(row.id)
          ? {
              state: releases.get(row.id) ? ('priority_first' as const) : ('all_invited' as const),
              standardReleaseAt: releases.get(row.id)?.toISOString() ?? null,
            }
          : null,
        actions: this.actions(row, role, own),
        createdAt: row.createdAt.toISOString(),
      };
    });
  }
}

/** Sem avatar nem nome completo antes do aceite. */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => `${part.charAt(0).toUpperCase()}.`)
    .join(' ');

export function assigned(row: RequestRow): string {
  if (!row.businessId) throw notFound();
  return row.businessId;
}
