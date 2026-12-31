/**
 * Movimento **fictício** para ver a agenda e as propostas do profissional (TASK-052): horários em torno
 * de hoje e pedidos abertos. A chave leva a data, então rodar de novo em outro dia cria horários atuais
 * sem apagar nada; no mesmo dia não duplica.
 */
import { and, asc, eq, inArray } from 'drizzle-orm';

import type { Database } from './client.js';
import {
  appointments,
  appointmentStatusHistory,
  businesses,
  businessMembers,
  categories,
  itemStaff,
  items,
  serviceRequestInvitations,
  serviceRequests,
  staffMembers,
} from './schema/index.js';

export const SEED_AGENDA_CUSTOMERS = [
  { email: 'agenda-marina@bora-marca.test', name: 'Marina Exemplo' },
  { email: 'agenda-rafael@bora-marca.test', name: 'Rafael Exemplo' },
  { email: 'agenda-joana@bora-marca.test', name: 'Joana Exemplo' },
] as const;

/** Dia relativo a hoje, hora local e situação. */
const SLOTS = [
  [-2, '09:00', 'completed'],
  [-1, '10:00', 'completed'],
  [-1, '15:00', 'no_show'],
  [0, '09:00', 'confirmed'],
  [0, '14:00', 'confirmed'],
  [0, '16:30', 'confirmed'],
  [1, '10:00', 'confirmed'],
  [1, '15:00', 'cancelled'],
  [3, '11:00', 'confirmed'],
  [6, '08:00', 'confirmed'],
] as const;

const PROPOSALS = [
  ['urgent', 'O chuveiro desarma o disjuntor quando ligado no quente.'],
  ['standard', 'Preciso instalar três tomadas novas na cozinha.'],
  ['flexible', 'Quero trocar as lâmpadas da área externa e revisar o quadro.'],
] as const;

const TIMEZONE = 'America/Sao_Paulo';
/** Socorro não tem horário de verão: o fuso é sempre -03:00. */
const at = (day: string, time: string) => new Date(`${day}T${time}:00-03:00`);
const dayOf = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE });

export async function seedActivity(
  db: Database,
  ownerUserId: string,
  customerOf: (email: string, name: string) => Promise<string>,
): Promise<void> {
  const customers: { id: string; name: string }[] = [];
  for (const customer of SEED_AGENDA_CUSTOMERS) {
    customers.push({
      id: await customerOf(customer.email, customer.name),
      name: customer.name,
    });
  }
  const now = new Date();
  const today = dayOf.format(now);
  const dayFrom = (offset: number) =>
    dayOf.format(new Date(at(today, '12:00').getTime() + offset * 24 * 60 * 60 * 1000));

  const owned = await db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      name: businesses.name,
      cityId: businesses.cityId,
    })
    .from(businesses)
    .innerJoin(businessMembers, eq(businessMembers.businessId, businesses.id))
    .where(eq(businessMembers.userId, ownerUserId))
    .orderBy(asc(businesses.slug));

  for (const business of owned) {
    const services = await db
      .select({ id: items.id, name: items.name, duration: items.durationMinutes })
      .from(items)
      .where(
        and(
          eq(items.businessId, business.id),
          eq(items.action, 'book'),
          eq(items.status, 'published'),
        ),
      )
      .orderBy(asc(items.slug));
    if (services.length === 0) continue;
    for (const [index, [offset, time, status]] of SLOTS.entries()) {
      const service = services[index % services.length];
      const customer = customers[index % customers.length];
      if (!service || !customer) continue;
      const [staff] = await db
        .select({ id: staffMembers.id, name: staffMembers.displayName })
        .from(staffMembers)
        .innerJoin(itemStaff, eq(itemStaff.staffMemberId, staffMembers.id))
        .where(eq(itemStaff.itemId, service.id))
        .limit(1);
      const day = dayFrom(offset);
      const duration = service.duration ?? 60;
      const startsAt = at(day, time);
      // Um horário que colide com outro, criado à mão, é deixado de fora.
      const [created] = await db
        .insert(appointments)
        .values({
          cityId: business.cityId,
          businessId: business.id,
          itemId: service.id,
          customerUserId: customer.id,
          staffMemberId: staff?.id ?? null,
          status,
          bookingMode: 'instant',
          confirmedAt: now,
          startsAt,
          endsAt: new Date(startsAt.getTime() + duration * 60_000),
          businessTimezone: TIMEZONE,
          itemNameSnapshot: service.name,
          durationMinutesSnapshot: duration,
          bufferMinutesSnapshot: 0,
          priceTypeSnapshot: 'on_request',
          currency: 'BRL',
          businessNameSnapshot: business.name,
          customerNameSnapshot: customer.name,
          staffNameSnapshot: staff?.name ?? null,
          paymentMethod: 'pix',
          idempotencyKey: `seed:appointment:${business.slug}:${day}:${time}`,
          ...(status === 'completed' ? { completedAt: startsAt } : {}),
          ...(status === 'cancelled' ? { cancelledAt: now } : {}),
          ...(status === 'no_show' ? { noShowParty: 'customer' } : {}),
        })
        .onConflictDoNothing()
        .returning({ id: appointments.id });
      if (created) {
        await db.insert(appointmentStatusHistory).values({
          appointmentId: created.id,
          toStatus: status,
          changedByUserId: customer.id,
          reason: 'seed de desenvolvimento',
        });
      }
    }
  }

  const electricians = await db
    .select({ id: businesses.id, cityId: businesses.cityId })
    .from(businesses)
    .where(inArray(businesses.slug, ['eletrica-exemplo-central', 'eletrica-exemplo-norte']));
  const [category] = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(and(eq(categories.kind, 'item'), eq(categories.slug, 'eletrica')));
  const cityId = electricians[0]?.cityId;
  if (!category || !cityId) return;
  for (const [index, [urgency, description]] of PROPOSALS.entries()) {
    const customer = customers[index % customers.length];
    if (!customer) continue;
    const key = `seed:request:${today}:${String(index)}`;
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const [created] = await db
      .insert(serviceRequests)
      .values({
        cityId,
        customerUserId: customer.id,
        requestMode: 'open_category',
        publicAreaLabel: 'Centro',
        categoryId: category.id,
        categoryNameSnapshot: category.name,
        customerNameSnapshot: customer.name,
        description,
        urgency,
        contextType: 'general',
        preferredTimezone: TIMEZONE,
        expiresAt,
        fannedOutAt: now,
        idempotencyKey: key,
      })
      .onConflictDoNothing()
      .returning({ id: serviceRequests.id });
    if (!created) continue;
    await db.insert(serviceRequestInvitations).values(
      electricians.map((business) => ({
        serviceRequestId: created.id,
        businessId: business.id,
      })),
    );
  }
}
