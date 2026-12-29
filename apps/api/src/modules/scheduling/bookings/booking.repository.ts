import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gt, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import {
  appointmentItems,
  appointmentRescheduleProposals,
  appointments,
  appointmentStatusHistory,
  availabilityExceptions,
  availabilityRules,
  businesses,
  businessCapabilities,
  businessLocations,
  businessMembers,
  cities,
  items,
  itemStaff,
  staffMembers,
  user,
  userProfiles,
} from '../../../database/schema/index.js';
import { BUSY } from './lifecycle.js';

export type AppointmentRow = typeof appointments.$inferSelect;
export type ServiceRow = typeof items.$inferSelect;
export type LineRow = typeof appointmentItems.$inferSelect;
type NewLine = Omit<typeof appointmentItems.$inferInsert, 'appointmentId'>;

const bookableService = and(
  eq(items.action, 'book'),
  eq(items.status, 'published'),
  isNull(items.deletedAt),
);

@Injectable()
export class BookingRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Negócio que aceita contratação: com responsável, aprovado e em cidade ativa. */
  async openBusiness(where: { slug: string } | { id: string }, db: DbOrTx = this.db) {
    const [row] = await db
      .select({ business: businesses, timezone: cities.timezone })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          'slug' in where ? eq(businesses.slug, where.slug) : eq(businesses.id, where.id),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
        ),
      );
    return row;
  }

  async business(businessId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select({ business: businesses, timezone: cities.timezone })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(eq(businesses.id, businessId));
    return row;
  }

  /** Vazio quando o responsável desligou a marcação (FR-CATALOG-015). */
  async items(businessId: string, db: DbOrTx = this.db): Promise<ServiceRow[]> {
    const rows = await db
      .select({ service: items })
      .from(items)
      .innerJoin(businesses, eq(businesses.id, items.businessId))
      .where(
        and(eq(items.businessId, businessId), eq(businesses.bookingEnabled, true), bookableService),
      )
      .orderBy(asc(items.name));
    return rows.map((row) => row.service);
  }

  /** Itens sem duração, se o negócio mostra o catálogo. */
  async products(businessId: string, db: DbOrTx = this.db): Promise<ServiceRow[]> {
    const rows = await db
      .select({ product: items })
      .from(items)
      .innerJoin(businesses, eq(businesses.id, items.businessId))
      .where(
        and(
          eq(items.businessId, businessId),
          eq(businesses.catalogVisible, true),
          eq(items.action, 'order'),
          eq(items.status, 'published'),
          isNull(items.deletedAt),
        ),
      )
      .orderBy(asc(items.name), asc(items.id))
      .limit(100);
    return rows.map((row) => row.product);
  }

  lines(appointmentIds: readonly string[], db: DbOrTx = this.db): Promise<LineRow[]> {
    if (appointmentIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(appointmentItems)
      .where(inArray(appointmentItems.appointmentId, [...appointmentIds]))
      .orderBy(
        desc(appointmentItems.durationMinutesSnapshot),
        asc(appointmentItems.itemNameSnapshot),
      );
  }

  async insertLines(appointmentId: string, lines: readonly NewLine[], db: DbOrTx): Promise<void> {
    await db.insert(appointmentItems).values(lines.map((line) => ({ ...line, appointmentId })));
  }

  async acceptsScheduling(businessId: string, db: DbOrTx = this.db): Promise<boolean> {
    const [row] = await db
      .select({ capability: businessCapabilities.capability })
      .from(businessCapabilities)
      .where(
        and(
          eq(businessCapabilities.businessId, businessId),
          eq(businessCapabilities.capability, 'scheduled_services'),
        ),
      );
    return Boolean(row);
  }

  /** Quem faz o serviço, ativo na agenda. */
  itemStaff(itemId: string, db: DbOrTx = this.db) {
    return db
      .select({ id: staffMembers.id, name: staffMembers.displayName })
      .from(itemStaff)
      .innerJoin(staffMembers, eq(staffMembers.id, itemStaff.staffMemberId))
      .where(
        and(
          eq(itemStaff.itemId, itemId),
          eq(staffMembers.isActive, true),
          isNull(staffMembers.deletedAt),
        ),
      )
      .orderBy(asc(staffMembers.displayName));
  }

  /** O item tem equipe ligada (não retirada) e ninguém na agenda: não há quem atenda. */
  async itemPaused(itemId: string, db: DbOrTx = this.db): Promise<boolean> {
    const rows = await db
      .select({ active: staffMembers.isActive })
      .from(itemStaff)
      .innerJoin(staffMembers, eq(staffMembers.id, itemStaff.staffMemberId))
      .where(and(eq(itemStaff.itemId, itemId), isNull(staffMembers.deletedAt)));
    return rows.length > 0 && rows.every((row) => !row.active);
  }

  staff(businessId: string, db: DbOrTx = this.db) {
    return db
      .select()
      .from(staffMembers)
      .where(and(eq(staffMembers.businessId, businessId), isNull(staffMembers.deletedAt)))
      .orderBy(asc(staffMembers.displayName));
  }

  /** Filtros da agenda: serviços e unidades do negócio, mesmo os que deixaram de ser publicados. */
  async agendaOptions(businessId: string) {
    const [offered, units] = await Promise.all([
      this.db
        .select({ id: items.id, name: items.name })
        .from(items)
        .where(and(eq(items.businessId, businessId), eq(items.action, 'book')))
        .orderBy(asc(items.name)),
      this.db
        .select({ id: businessLocations.id, name: businessLocations.name })
        .from(businessLocations)
        .where(
          and(eq(businessLocations.businessId, businessId), isNull(businessLocations.deletedAt)),
        )
        .orderBy(asc(businessLocations.name)),
    ]);
    return { items: offered, locations: units };
  }

  exceptions(businessId: string, from: Date, to: Date, db: DbOrTx = this.db) {
    return db
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.businessId, businessId),
          lt(availabilityExceptions.startsAt, to),
          gt(availabilityExceptions.endsAt, from),
        ),
      );
  }

  /** Unidade principal, expediente, bloqueios e reservas em `[from, to)`: uma consulta por assunto. */
  async schedules(businessIds: readonly string[], from: Date, to: Date, db: DbOrTx = this.db) {
    const ids = [...businessIds];
    const locations = await db
      .select({ id: businessLocations.id, businessId: businessLocations.businessId })
      .from(businessLocations)
      .where(
        and(
          inArray(businessLocations.businessId, ids),
          eq(businessLocations.isPrimary, true),
          isNull(businessLocations.deletedAt),
        ),
      );
    const rules = await db
      .select()
      .from(availabilityRules)
      .where(inArray(availabilityRules.businessId, ids));
    const exceptions = await db
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          inArray(availabilityExceptions.businessId, ids),
          lt(availabilityExceptions.startsAt, to),
          gt(availabilityExceptions.endsAt, from),
        ),
      );
    const busy = await db
      .select()
      .from(appointments)
      .where(
        and(
          inArray(appointments.businessId, ids),
          inArray(appointments.status, [...BUSY]),
          lt(appointments.startsAt, to),
          gt(appointments.endsAt, from),
        ),
      );
    const notices = await db
      .select({ id: businesses.id, minNoticeMinutes: businesses.bookingMinNoticeMinutes })
      .from(businesses)
      .where(inArray(businesses.id, ids));
    const active = await db
      .select({ businessId: staffMembers.businessId })
      .from(staffMembers)
      .where(
        and(
          inArray(staffMembers.businessId, ids),
          eq(staffMembers.isActive, true),
          isNull(staffMembers.deletedAt),
        ),
      );
    const settings = new Map(
      notices.map((row) => [
        row.id,
        {
          minNoticeMinutes: row.minNoticeMinutes,
          activeStaff: active.filter((member) => member.businessId === row.id).length,
        },
      ]),
    );
    return { locations, rules, exceptions, busy, settings };
  }

  /**
   * O que a consulta por categoria precisa de vários negócios: quais o usuário administra, quais aceitam
   * contratação (com o fuso), os itens agendáveis e quem faz cada um.
   */
  async offered(userId: string, businessIds: readonly string[], db: DbOrTx = this.db) {
    const ids = [...businessIds];
    const mine = await db
      .select({ businessId: businessMembers.businessId })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.userId, userId),
          inArray(businessMembers.businessId, ids),
          eq(businessMembers.status, 'active'),
        ),
      );
    const open = await db
      .select({ businessId: businesses.id, timezone: cities.timezone })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          inArray(businesses.id, ids),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
        ),
      );
    const services = await db
      .select({ service: items })
      .from(items)
      .innerJoin(businesses, eq(businesses.id, items.businessId))
      .where(
        and(
          inArray(items.businessId, ids),
          or(
            and(eq(businesses.bookingEnabled, true), bookableService),
            // Sem horário marcado, só o preço fixo fecha pedido (FR-ORDER-002).
            and(
              eq(businesses.catalogVisible, true),
              eq(items.action, 'order'),
              eq(items.priceType, 'fixed'),
              eq(items.status, 'published'),
              isNull(items.deletedAt),
            ),
          ),
        ),
      )
      .orderBy(asc(items.name));
    const staff = await db
      .select({ itemId: itemStaff.itemId, id: staffMembers.id, active: staffMembers.isActive })
      .from(itemStaff)
      .innerJoin(staffMembers, eq(staffMembers.id, itemStaff.staffMemberId))
      .where(
        and(
          inArray(
            itemStaff.itemId,
            services.map((row) => row.service.id),
          ),
          isNull(staffMembers.deletedAt),
        ),
      );
    return {
      mine: new Set(mine.map((row) => row.businessId)),
      timezones: new Map(open.map((row) => [row.businessId, row.timezone])),
      services: services.map((row) => row.service),
      staff,
    };
  }

  /** Horários que ainda contam para o limite; a trava por cliente serializa reservas paralelas. */
  async activeFor(customerUserId: string, now: Date, tx: DbOrTx) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`booking:${customerUserId}`}))`);
    return tx
      .select({
        businessId: appointments.businessId,
        staffMemberId: appointments.staffMemberId,
      })
      .from(appointments)
      .where(
        and(
          eq(appointments.customerUserId, customerUserId),
          inArray(appointments.status, ['confirmed', 'on_the_way', 'in_progress']),
          gt(appointments.endsAt, now),
        ),
      );
  }

  /** Serializa escritas na agenda do negócio: um horário sem profissional disputa com os da equipe. */
  async lockCapacity(businessId: string, tx: DbOrTx): Promise<void> {
    await tx
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .for('no key update');
  }

  async customer(userId: string, db: DbOrTx) {
    const [row] = await db
      .select({
        name: user.name,
        displayName: userProfiles.displayName,
        phone: userProfiles.phoneE164,
      })
      .from(user)
      .leftJoin(userProfiles, eq(userProfiles.userId, user.id))
      .where(eq(user.id, userId));
    return row;
  }

  async byKey(userId: string, key: string, db: DbOrTx) {
    const [row] = await db
      .select()
      .from(appointments)
      .where(and(eq(appointments.customerUserId, userId), eq(appointments.idempotencyKey, key)));
    return row;
  }

  async insert(values: typeof appointments.$inferInsert, tx: DbOrTx): Promise<AppointmentRow> {
    const [row] = await tx.insert(appointments).values(values).returning();
    if (!row) throw new Error('appointment not inserted');
    return row;
  }

  async find(id: string, db: DbOrTx = this.db): Promise<AppointmentRow | undefined> {
    const [row] = await db.select().from(appointments).where(eq(appointments.id, id));
    return row;
  }

  async lock(id: string, tx: DbOrTx): Promise<AppointmentRow | undefined> {
    const [row] = await tx.select().from(appointments).where(eq(appointments.id, id)).for('update');
    return row;
  }

  async update(
    row: AppointmentRow,
    values: Partial<typeof appointments.$inferInsert>,
    tx: DbOrTx,
  ): Promise<AppointmentRow> {
    const [updated] = await tx
      .update(appointments)
      .set({ ...values, version: row.version + 1, updatedAt: new Date() })
      .where(eq(appointments.id, row.id))
      .returning();
    if (!updated) throw new Error('appointment not updated');
    return updated;
  }

  async history(values: typeof appointmentStatusHistory.$inferInsert, tx: DbOrTx): Promise<void> {
    await tx.insert(appointmentStatusHistory).values(values);
  }

  async pendingProposal(appointmentId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(appointmentRescheduleProposals)
      .where(
        and(
          eq(appointmentRescheduleProposals.appointmentId, appointmentId),
          eq(appointmentRescheduleProposals.status, 'pending'),
          gt(appointmentRescheduleProposals.expiresAt, new Date()),
        ),
      );
    return row;
  }

  async closeProposals(
    appointmentId: string,
    status: 'accepted' | 'rejected' | 'cancelled',
    userId: string | null,
    tx: DbOrTx,
  ): Promise<void> {
    const now = new Date();
    await tx
      .update(appointmentRescheduleProposals)
      .set({ status, decidedByUserId: userId, decidedAt: now, updatedAt: now })
      .where(
        and(
          eq(appointmentRescheduleProposals.appointmentId, appointmentId),
          eq(appointmentRescheduleProposals.status, 'pending'),
        ),
      );
  }

  async insertProposal(
    values: typeof appointmentRescheduleProposals.$inferInsert,
    tx: DbOrTx,
  ): Promise<void> {
    await tx.insert(appointmentRescheduleProposals).values(values);
  }

  forCustomer(userId: string) {
    return this.db
      .select()
      .from(appointments)
      .where(eq(appointments.customerUserId, userId))
      .orderBy(desc(appointments.startsAt))
      .limit(100);
  }

  inRange(
    businessId: string,
    from: Date,
    to: Date,
    filter: {
      staffIds?: string[] | undefined;
      status?: AppointmentRow['status'] | undefined;
      itemId?: string | undefined;
      locationId?: string | undefined;
    },
  ) {
    return this.db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.businessId, businessId),
          lt(appointments.startsAt, to),
          gt(appointments.endsAt, from),
          filter.status ? eq(appointments.status, filter.status) : undefined,
          filter.itemId
            ? sql`exists (select 1 from ${appointmentItems}
                where ${appointmentItems.appointmentId} = ${appointments.id}
                and ${appointmentItems.itemId} = ${filter.itemId})`
            : undefined,
          filter.locationId ? eq(appointments.locationId, filter.locationId) : undefined,
          filter.staffIds ? inArray(appointments.staffMemberId, filter.staffIds) : undefined,
        ),
      )
      .orderBy(asc(appointments.startsAt))
      .limit(500);
  }

  async membership(userId: string, businessId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.userId, userId),
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.status, 'active'),
        ),
      );
    return row;
  }

  async managerIds(businessId: string, db: DbOrTx): Promise<string[]> {
    const rows = await db
      .select({ userId: businessMembers.userId })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.status, 'active'),
          inArray(businessMembers.role, ['owner', 'manager']),
        ),
      );
    return rows.map((row) => row.userId);
  }

  /** Donos e gerentes que ligaram os alertas operacionais. */
  async alertedManagerIds(businessId: string, db: DbOrTx): Promise<string[]> {
    const rows = await db
      .select({ userId: businessMembers.userId })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.status, 'active'),
          inArray(businessMembers.role, ['owner', 'manager']),
          eq(businessMembers.operationalAlerts, true),
        ),
      );
    return rows.map((row) => row.userId);
  }

  async setOperationalAlerts(userId: string, businessId: string, enabled: boolean): Promise<void> {
    await this.db
      .update(businessMembers)
      .set({ operationalAlerts: enabled, updatedAt: new Date() })
      .where(and(eq(businessMembers.userId, userId), eq(businessMembers.businessId, businessId)));
  }

  /** Conta do profissional, só se ele for membro ativo do mesmo negócio. */
  async staffUserId(staffId: string, db: DbOrTx): Promise<string | null> {
    const [row] = await db
      .select({ userId: businessMembers.userId })
      .from(staffMembers)
      .innerJoin(
        businessMembers,
        and(
          eq(businessMembers.businessId, staffMembers.businessId),
          eq(businessMembers.userId, staffMembers.userId),
          eq(businessMembers.status, 'active'),
        ),
      )
      .where(eq(staffMembers.id, staffId));
    return row?.userId ?? null;
  }

  async primaryLocation(businessId: string, db: DbOrTx) {
    const [row] = await db
      .select()
      .from(businessLocations)
      .where(
        and(
          eq(businessLocations.businessId, businessId),
          eq(businessLocations.isPrimary, true),
          isNull(businessLocations.deletedAt),
        ),
      );
    return row;
  }

  async expireProposals(now: Date, tx: DbOrTx): Promise<void> {
    await tx
      .update(appointmentRescheduleProposals)
      .set({ status: 'expired', decidedAt: now, updatedAt: now })
      .where(
        and(
          eq(appointmentRescheduleProposals.status, 'pending'),
          lte(appointmentRescheduleProposals.expiresAt, now),
        ),
      );
  }

  /** Pedidos sem resposta no prazo, travados para um só processo. */
  dueExpiry(now: Date, tx: DbOrTx) {
    return tx
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.status, 'pending_provider'),
          or(lte(appointments.expiresAt, now), lte(appointments.startsAt, now)),
        ),
      )
      .limit(100)
      .for('update', { skipLocked: true });
  }
}
