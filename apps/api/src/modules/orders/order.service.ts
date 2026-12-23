import { randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import type { CreateOrder, Order, OrderTransition, Shop } from '@bora-marca/contracts';

import { idempotencyKeyReused, notFound } from '../../common/errors.js';
import type { DbOrTx } from '../../database/client.js';
import type { Actor } from '../authz/actor.js';
import { NotificationPipeline } from '../notifications/notification-pipeline.js';
import { zonedToUtc } from '../scheduling/zoned-time.js';
import { orderActions } from './order-lifecycle.js';
import { OrderNotices } from './order-notices.js';
import { priceItems } from './order-pricing.js';
import {
  orderActionNotAllowed,
  orderReasonRequired,
  ownShop,
  priceChanged,
  tooSoon,
} from './order.errors.js';
import { OrderRepository, type OrderRow } from './order.repository.js';

type Role = 'customer' | 'provider';

const MINUTE = 60_000;
/** Prazo máximo de resposta; encurta quando a data pedida está próxima. */
const ANSWER_MINUTES = 24 * 60;
/** Folga mínima para o negócio responder antes da data pedida. */
const MARGIN_MINUTES = 60;

@Injectable()
export class OrderService {
  constructor(
    @Inject(OrderRepository) private readonly repo: OrderRepository,
    @Inject(OrderNotices) private readonly notices: OrderNotices,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
  ) {}

  async shop(actor: Actor, slug: string): Promise<Shop> {
    const found = await this.repo.openBusiness(slug);
    if (!found) throw notFound();
    const { business, timezone } = found;
    const catalog = business.catalogVisible ? await this.repo.published(business.id) : [];
    const hidden = business.publicSourceOptOutAt !== null || !business.whatsappEnabled;
    const phone = hidden ? null : business.phoneE164;
    const managers = await this.repo.managerIds(business.id);
    return {
      businessName: business.name,
      businessSlug: business.slug,
      timezone,
      whatsappUrl: phone ? `https://wa.me/${phone.replace(/\D/g, '')}` : null,
      canOrder: !managers.includes(actor.userId),
      items: catalog.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        priceType: item.priceType,
        priceMinMinor: item.priceMinMinor,
        priceMaxMinor: item.priceMaxMinor,
        priceNote: item.priceNote,
      })),
    };
  }

  async create(actor: Actor, input: CreateOrder, key: string): Promise<Order> {
    const row = await this.repo.transaction(async (tx) => {
      const found = await this.repo.openBusiness(input.businessSlug, tx);
      if (!found) throw notFound();
      const { business, timezone } = found;
      const managers = await this.repo.managerIds(business.id, tx);
      if (managers.includes(actor.userId)) throw ownShop();

      const ids = input.items.map((item) => item.itemId);
      const catalog = await this.repo.lockItems(business.id, ids, tx);
      // Depois da trava: duas tentativas com a mesma chave se enxergam.
      const previous = await this.repo.byKey(actor.userId, key, tx);
      if (previous) {
        if (
          previous.businessId !== business.id ||
          previous.totalMinor !== input.expectedTotalMinor
        ) {
          throw idempotencyKeyReused();
        }
        return previous;
      }

      if (!business.catalogVisible) throw notFound();
      const { lines, subtotalMinor } = priceItems(input.items, catalog);
      if (subtotalMinor !== input.expectedTotalMinor) throw priceChanged();

      const requested = zonedToUtc(input.requestedAt, timezone);
      const expiresAt = this.deadline(requested);

      const customer = await this.repo.customer(actor.userId, tx);
      const created = await this.repo.insert(
        {
          orderNumber: randomBytes(5).toString('hex').toUpperCase(),
          cityId: business.cityId,
          businessId: business.id,
          customerUserId: actor.userId,
          requestedFulfillmentAt: requested,
          businessTimezone: timezone,
          expiresAt,
          subtotalMinor,
          totalMinor: subtotalMinor,
          paymentMethod: input.paymentMethod,
          notes: input.notes,
          businessNameSnapshot: business.name,
          customerNameSnapshot: customer?.displayName ?? customer?.name ?? 'Cliente',
          customerPhoneSnapshot: customer?.phone ?? null,
          idempotencyKey: key,
        },
        lines,
        tx,
      );
      await this.repo.history(
        { orderId: created.id, toStatus: 'pending_provider', changedByUserId: actor.userId },
        tx,
      );
      await this.notices.send('created', created, managers, tx);
      return created;
    });
    this.pipeline.kick();
    return this.view(row, 'customer');
  }

  async mine(actor: Actor): Promise<Order[]> {
    return this.views(await this.repo.mine(actor.userId), 'customer');
  }

  async inbox(actor: Actor, businessId: string): Promise<Order[]> {
    if (!(await this.repo.managerIds(businessId)).includes(actor.userId)) throw notFound();
    return this.views(await this.repo.forBusiness(businessId), 'provider');
  }

  async get(actor: Actor, orderId: string): Promise<Order> {
    const { row, role } = await this.repo.transaction((tx) => this.participant(actor, orderId, tx));
    return this.view(row, role);
  }

  transition(actor: Actor, orderId: string, input: OrderTransition): Promise<Order> {
    return this.change(actor, orderId, async (row, tx, role) => {
      const { action, reason } = input;
      this.assertAllowed(row, role, action);
      if ((action === 'reject' || action === 'cancel') && !reason) throw orderReasonRequired();
      const other =
        role === 'customer' ? await this.repo.managerIds(row.businessId, tx) : [row.customerUserId];
      const next = {
        confirm: { status: 'confirmed', confirmedAt: new Date() },
        reject: { status: 'rejected', statusReason: reason },
        prepare: { status: 'preparing' },
        ready: { status: 'ready_for_pickup' },
        complete: { status: 'completed', completedAt: new Date() },
        cancel: { status: 'cancelled', statusReason: reason },
      } as const;
      const changes = next[action];
      const moved = await this.repo.update(row, changes, tx);
      await this.repo.history(
        {
          orderId: row.id,
          fromStatus: row.status,
          toStatus: changes.status,
          changedByUserId: actor.userId,
          reason,
        },
        tx,
      );
      await this.notices.send(changes.status, moved, other, tx);
      return moved;
    });
  }

  reportPayment(actor: Actor, orderId: string): Promise<Order> {
    return this.change(actor, orderId, (row, tx, role) => {
      if (role === 'customer' && row.paymentStatus === 'reported_paid') return Promise.resolve(row);
      this.assertAllowed(row, role, 'report_paid');
      return this.repo.update(row, { paymentStatus: 'reported_paid' }, tx);
    });
  }

  dispute(actor: Actor, orderId: string, reason: string): Promise<Order> {
    return this.change(actor, orderId, async (row, tx, role) => {
      this.assertAllowed(row, role, 'dispute');
      const disputed = await this.repo.update(
        row,
        {
          disputeReason: reason,
          disputeOpenedByUserId: actor.userId,
          disputeOpenedAt: new Date(),
        },
        tx,
      );
      const other =
        role === 'customer' ? await this.repo.managerIds(row.businessId, tx) : [row.customerUserId];
      await this.notices.send('disputed', disputed, other, tx);
      return disputed;
    });
  }

  /** A data pedida precisa dar tempo de resposta; o prazo nunca passa dela. */
  private deadline(requested: Date): Date {
    const now = Date.now();
    const latestAnswer = requested.getTime();
    if (latestAnswer < now + MARGIN_MINUTES * MINUTE) throw tooSoon();
    return new Date(Math.min(now + ANSWER_MINUTES * MINUTE, latestAnswer));
  }

  private async participant(actor: Actor, orderId: string, tx: DbOrTx) {
    const row = await this.repo.lock(orderId, tx);
    if (!row) throw notFound();
    if (row.customerUserId === actor.userId) return { row, role: 'customer' as Role };
    const managers = await this.repo.managerIds(row.businessId, tx);
    if (!managers.includes(actor.userId)) throw notFound();
    return { row, role: 'provider' as Role };
  }

  private async change(
    actor: Actor,
    orderId: string,
    work: (row: OrderRow, tx: DbOrTx, role: Role) => Promise<OrderRow>,
  ): Promise<Order> {
    const result = await this.repo.transaction(async (tx) => {
      const { row, role } = await this.participant(actor, orderId, tx);
      return { row: await work(row, tx, role), role };
    });
    this.pipeline.kick();
    return this.view(result.row, result.role);
  }

  private actions(row: OrderRow, role: Role) {
    return orderActions(role, {
      status: row.status,
      paymentPending: row.paymentStatus === 'pending',
      disputed: row.disputeOpenedAt !== null,
      answerExpired: row.expiresAt.getTime() <= Date.now(),
    });
  }

  private assertAllowed(row: OrderRow, role: Role, action: Order['actions'][number]): void {
    if (!this.actions(row, role).includes(action)) throw orderActionNotAllowed();
  }

  private async view(row: OrderRow, role: Role): Promise<Order> {
    const [view] = await this.views([row], role);
    if (!view) throw notFound();
    return view;
  }

  private async views(rows: readonly OrderRow[], role: Role): Promise<Order[]> {
    const lines = await this.repo.items(rows.map((row) => row.id));
    return rows.map((row) => ({
      id: row.id,
      number: row.orderNumber,
      role,
      status: row.status,
      businessName: row.businessNameSnapshot,
      customerName: row.customerNameSnapshot,
      // O negócio recebe o telefone só depois de confirmar.
      customerPhone:
        role === 'customer' || row.confirmedAt !== null ? row.customerPhoneSnapshot : null,
      items: lines
        .filter((line) => line.orderId === row.id)
        .map((line) => ({
          name: line.itemNameSnapshot,
          quantity: line.quantity,
          lineTotalMinor: line.lineTotalMinor,
        })),
      totalMinor: row.totalMinor,
      currency: row.currency,
      notes: row.notes,
      requestedAt: row.requestedFulfillmentAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      timezone: row.businessTimezone,
      paymentMethod: row.paymentMethod,
      paymentStatus: row.paymentStatus,
      statusReason: row.statusReason,
      disputed: row.disputeOpenedAt !== null,
      actions: this.actions(row, role),
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
