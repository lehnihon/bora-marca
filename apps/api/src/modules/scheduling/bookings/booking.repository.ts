import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gt, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import {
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
  services,
  serviceStaff,
  staffMembers,
  user,
  userProfiles,
} from '../../../database/schema/index.js';
import { BUSY } from './lifecycle.js';

export type AppointmentRow = typeof appointments.$inferSelect;
export type ProposalRow = typeof appointmentRescheduleProposals.$inferSelect;
export type ServiceRow = typeof services.$inferSelect;

const bookableService = and(
  eq(services.bookingMode, 'scheduled'),
  eq(services.status, 'published'),
  isNull(services.deletedAt),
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
  async services(businessId: string, db: DbOrTx = this.db): Promise<ServiceRow[]> {
    const rows = await db
      .select({ service: services })
      .from(services)
      .innerJoin(businesses, eq(businesses.id, services.businessId))
      .where(
        and(
          eq(services.businessId, businessId),
          eq(businesses.bookingEnabled, true),
          bookableService,
        ),
      )
      .orderBy(asc(services.name));
    return rows.map((row) => row.service);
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
  serviceStaff(serviceId: string, db: DbOrTx = this.db) {
    return db
      .select({ id: staffMembers.id, name: staffMembers.displayName })
      .from(serviceStaff)
      .innerJoin(staffMembers, eq(staffMembers.id, serviceStaff.staffMemberId))
      .where(
        and(
          eq(serviceStaff.serviceId, serviceId),
          eq(staffMembers.isActive, true),
          isNull(staffMembers.deletedAt),
        ),
      )
      .orderBy(asc(staffMembers.displayName));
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
        .select({ id: services.id, name: services.name })
        .from(services)
        .where(and(eq(services.businessId, businessId), eq(services.bookingMode, 'scheduled')))
        .orderBy(asc(services.name)),
      this.db
        .select({ id: businessLocations.id, name: businessLocations.name })
        .from(businessLocations)
        .where(
          and(eq(businessLocations.businessId, businessId), isNull(businessLocations.deletedAt)),
        )
        .orderBy(asc(businessLocations.name)),
    ]);
    return { services: offered, locations: units };
  }

  rules(businessId: string, db: DbOrTx) {
    return db.select().from(availabilityRules).where(eq(availabilityRules.businessId, businessId));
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

  /** Reservas que ocupam o intervalo `[from, to)`. */
  busy(businessId: string, from: Date, to: Date, db: DbOrTx) {
    return db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.businessId, businessId),
          inArray(appointments.status, [...BUSY]),
          lt(appointments.startsAt, to),
          gt(appointments.endsAt, from),
        ),
      );
  }

  /** Serializa escritas na agenda do profissional ou, sem ele, do negócio. */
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

  async lockCapacity(businessId: string, staffId: string | null, tx: DbOrTx): Promise<void> {
    if (staffId) {
      await tx
        .select({ id: staffMembers.id })
        .from(staffMembers)
        .where(eq(staffMembers.id, staffId))
        .for('update');
    } else {
      await tx
        .select({ id: businesses.id })
        .from(businesses)
        .where(eq(businesses.id, businessId))
        .for('update');
    }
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
      serviceId?: string | undefined;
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
          filter.serviceId ? eq(appointments.serviceId, filter.serviceId) : undefined,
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
