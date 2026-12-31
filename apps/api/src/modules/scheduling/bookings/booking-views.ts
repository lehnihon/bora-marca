import { Inject, Injectable } from '@nestjs/common';
import type { Appointment } from '@bora-marca/contracts';

import { notFound } from '../../../common/errors.js';
import type { DbOrTx } from '../../../database/client.js';
import type { Actor } from '../../authz/actor.js';
import { BusinessImages } from '../../businesses/media/business-images.js';
import { chatUrl, localDayTime } from '../../catalog/discovery/whatsapp.js';
import { CustomerPhotos } from '../../users/customer-photos.js';
import { type AppointmentRow, BookingRepository, type LineRow } from './booking.repository.js';
import { allowedActions, BUSY, type Role } from './lifecycle.js';

const CONFIRMED = new Set(['confirmed', 'on_the_way', 'in_progress']);

function appointmentChat(
  row: AppointmentRow,
  role: Role,
  businessPhone: string | null,
): string | null {
  const when = localDayTime(row.startsAt, row.businessTimezone);
  if (role === 'customer') {
    return businessPhone
      ? chatUrl(businessPhone, `Olá! Sobre o meu horário em ${when} na Bora Marca.`)
      : null;
  }
  return row.customerPhoneSnapshot
    ? chatUrl(
        row.customerPhoneSnapshot,
        `Olá! Aqui é da ${row.businessNameSnapshot}, sobre o seu horário em ${when}.`,
      )
    : null;
}

@Injectable()
export class BookingViews {
  constructor(
    @Inject(BookingRepository) private readonly repo: BookingRepository,
    @Inject(CustomerPhotos) private readonly photos: CustomerPhotos,
    @Inject(BusinessImages) private readonly images: BusinessImages,
  ) {}

  /** Quem a conta é neste agendamento; quem não participa recebe `404`. */
  async roleOf(actor: Actor, row: AppointmentRow, db?: DbOrTx): Promise<Role> {
    if (row.customerUserId === actor.userId) return 'customer';
    const member = await this.repo.membership(actor.userId, row.businessId, db);
    if (member?.role === 'owner' || member?.role === 'manager') return 'provider';
    if (member && row.staffMemberId) {
      const staff = await this.repo.staff(row.businessId, db);
      if (staff.some((item) => item.id === row.staffMemberId && item.userId === actor.userId)) {
        return 'provider';
      }
    }
    throw notFound();
  }

  async one(row: AppointmentRow, role: Role, now = new Date()): Promise<Appointment> {
    const [view] = await this.many([row], role, now);
    if (!view) throw notFound();
    return view;
  }

  async many(rows: AppointmentRow[], role: Role, now = new Date()): Promise<Appointment[]> {
    const businesses = new Map<string, { slug: string; whatsappPhone: string | null }>();
    const photos =
      role === 'provider'
        ? await this.photos.urls(
            rows.filter((row) => CONFIRMED.has(row.status)).map((row) => row.customerUserId),
          )
        : new Map<string, string>();
    const images = await this.images.urls(rows.map((row) => row.businessId));
    const lines = await this.repo.lines(rows.map((row) => row.id));
    return Promise.all(
      rows.map(async (row) => {
        let business = businesses.get(row.businessId);
        if (!business) {
          const found = await this.repo.business(row.businessId);
          if (!found) throw notFound();
          business = {
            slug: found.business.slug,
            whatsappPhone: found.business.whatsappEnabled ? found.business.phoneE164 : null,
          };
          businesses.set(row.businessId, business);
        }
        const photo = CONFIRMED.has(row.status) ? photos.get(row.customerUserId) : undefined;
        return this.view(row, role, business, now, photo ?? null, {
          businessImageUrl: images.get(row.businessId) ?? null,
          lines: lines.filter((line) => line.appointmentId === row.id),
        });
      }),
    );
  }

  private async view(
    row: AppointmentRow,
    role: Role,
    business: { slug: string; whatsappPhone: string | null },
    now: Date,
    customerPhotoUrl: string | null,
    extra: { businessImageUrl: string | null; lines: readonly LineRow[] },
  ): Promise<Appointment> {
    const proposal = await this.repo.pendingProposal(row.id);
    const busy = BUSY.includes(row.status);
    const blocks = busy ? await this.repo.exceptions(row.businessId, row.startsAt, row.endsAt) : [];
    const provider = role === 'provider';
    return {
      id: row.id,
      businessId: row.businessId,
      businessSlug: business.slug,
      whatsappUrl: appointmentChat(row, role, business.whatsappPhone),
      businessName: row.businessNameSnapshot,
      businessImageUrl: extra.businessImageUrl,
      itemId: row.itemId,
      itemName: row.itemNameSnapshot,
      items: extra.lines.map((line) => ({
        itemId: line.itemId,
        name: line.itemNameSnapshot,
        quantity: line.quantity,
        durationMinutes: line.durationMinutesSnapshot,
        priceType: line.priceTypeSnapshot,
        priceMinMinor: line.priceMinMinorSnapshot,
        priceMaxMinor: line.priceMaxMinorSnapshot,
        priceNote: line.priceNoteSnapshot,
        currency: row.currency,
      })),
      staffId: row.staffMemberId,
      staffName: row.staffNameSnapshot,
      status: row.status,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
      timezone: row.businessTimezone,
      durationMinutes: row.durationMinutesSnapshot,
      priceType: row.priceTypeSnapshot,
      priceMinMinor: row.priceMinMinorSnapshot,
      priceMaxMinor: row.priceMaxMinorSnapshot,
      priceNote: row.priceNoteSnapshot,
      currency: row.currency,
      cancellationPolicy: row.cancellationPolicySnapshot,
      address: CONFIRMED.has(row.status) ? row.locationAddressSnapshot : null,
      paymentMethod: row.paymentMethod,
      paymentStatus: row.paymentStatus,
      paymentReportedBy: row.paymentReportedByUserId
        ? row.paymentReportedByUserId === row.customerUserId
          ? 'customer'
          : 'provider'
        : null,
      role,
      customerName: provider ? row.customerNameSnapshot : null,
      customerPhone: provider ? row.customerPhoneSnapshot : null,
      customerPhotoUrl,
      notes: row.customerNotes,
      statusReason: row.cancellationReason,
      disputed: row.disputeOpenedAt !== null,
      // Quem já iniciou está em atendimento; só falta aviso para o que ninguém tocou.
      awaitingUpdate: busy && row.status !== 'in_progress' && row.endsAt <= now,
      conflict: blocks.some(
        (item) =>
          item.kind === 'closed' &&
          (item.staffMemberId === null || item.staffMemberId === row.staffMemberId),
      ),
      proposal: proposal
        ? {
            startsAt: proposal.proposedStartsAt.toISOString(),
            byMe: proposal.proposedByRole === role,
            expiresAt: proposal.expiresAt.toISOString(),
          }
        : null,
      actions: allowedActions({
        status: row.status,
        role,
        startsAt: row.startsAt,
        now,
        proposalByOther: proposal !== undefined && proposal.proposedByRole !== role,
        hasStaff: row.staffMemberId !== null,
        disputed: row.disputeOpenedAt !== null,
      }),
    };
  }
}
