import { Inject, Injectable } from '@nestjs/common';
import type {
  TrackingAccessGrant,
  TrackingAccessRequest,
  TrackingPointInput,
  TrackingSession,
} from '@bora-marca/contracts';

import { conflict, fieldInvalid, notFound } from '../../common/errors.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { RequestRepository } from '../quotes/request.repository.js';
import { BookingRepository } from '../scheduling/bookings/booking.repository.js';
import { BookingViews } from '../scheduling/bookings/booking-views.js';
import { TrackingNotices } from './tracking-notices.js';
import { endedValues } from './tracking-sessions.js';
import { type SessionRow, TrackingRepository, type TrackingSource } from './tracking.repository.js';

const STALE_MS = 120_000;
/** Envios mais frequentes que isto são ignorados: a meta é um a cada 30 s. */
const MIN_INTERVAL_MS = 10_000;
const MAX_DELAY_MS = 5 * 60_000;
const CLOCK_SKEW_MS = 60_000;

const closed = () => conflict('O compartilhamento de localização já foi encerrado.');

@Injectable()
export class TrackingService {
  constructor(
    @Inject(TrackingRepository) private readonly repo: TrackingRepository,
    @Inject(BookingRepository) private readonly bookings: BookingRepository,
    @Inject(BookingViews) private readonly views: BookingViews,
    @Inject(RequestRepository) private readonly requests: RequestRepository,
    @Inject(TrackingNotices) private readonly notices: TrackingNotices,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async bySource(actor: Actor, source: TrackingSource): Promise<TrackingSession> {
    await this.assertParticipant(actor, source);
    const row = await this.repo.bySource(source);
    if (!row) throw notFound();
    return this.view(actor, row);
  }

  async addPoint(actor: Actor, id: string, input: TrackingPointInput): Promise<TrackingSession> {
    const found = await this.sharer(actor, id);
    const row = await this.repo.transaction(async (tx) => {
      const session = await this.repo.lock(found.id, tx);
      const now = new Date();
      if (!session?.startedAt || session.status !== 'active' || session.expiresAt <= now) {
        throw closed();
      }
      if (await this.repo.hasEvent(session.id, input.clientEventId, tx)) return session;
      const recordedAt = new Date(input.recordedAt);
      const oldest = Math.max(
        now.getTime() - MAX_DELAY_MS,
        session.startedAt.getTime() - CLOCK_SKEW_MS,
      );
      if (recordedAt.getTime() < oldest || recordedAt.getTime() > now.getTime() + CLOCK_SKEW_MS) {
        throw fieldInvalid('recordedAt', 'out_of_window', 'Posição antiga ou com horário errado.');
      }
      const last = await this.repo.lastPoint(session.id, tx);
      if (last && recordedAt.getTime() - last.recordedAt.getTime() < MIN_INTERVAL_MS) {
        return session;
      }
      await this.repo.addPoint(
        { ...input, recordedAt, sessionId: session.id, sequenceNo: (last?.sequenceNo ?? 0) + 1 },
        tx,
      );
      return this.repo.update(session.id, { lastPointAt: recordedAt }, tx);
    });
    return this.view(actor, row);
  }

  /** Encerra a coleta sem mexer no atendimento; a sessão não reabre. */
  async revoke(actor: Actor, id: string): Promise<TrackingSession> {
    const found = await this.sharer(actor, id);
    const row = await this.repo.transaction(async (tx) => {
      const session = await this.repo.lock(found.id, tx);
      if (!session) throw notFound();
      if (session.status !== 'active' && session.status !== 'inactive') return session;
      const now = new Date();
      const ended = await this.repo.update(
        session.id,
        {
          ...endedValues('cancelled', now),
          consentRevokedAt: now,
          revocationReason: 'provider_request',
        },
        tx,
      );
      await this.notices.send('ended', ended, tx);
      return ended;
    });
    return this.view(actor, row);
  }

  /** Abre a janela do suporte. O papel é conferido na rota; o caso e o motivo ficam auditados. */
  async grantSupport(actor: Actor, input: TrackingAccessRequest): Promise<TrackingAccessGrant> {
    const source =
      input.sourceType === 'appointment'
        ? { appointmentId: input.sourceId }
        : { serviceRequestId: input.sourceId };
    const grant = await this.repo.transaction(async (tx) => {
      const session = await this.repo.bySource(source, tx);
      if (!session) throw notFound();
      const created = await this.repo.addGrant(
        {
          sessionId: session.id,
          grantedToUserId: actor.userId,
          caseReference: input.caseReference,
          justification: input.justification,
          expiresAt: new Date(Date.now() + input.minutes * 60_000),
        },
        tx,
      );
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'tracking_access_granted',
          targetType: 'tracking_session',
          targetId: session.id,
          reason: `${input.caseReference}: ${input.justification}`,
        },
        tx,
      );
      return created;
    });
    return { id: grant.id, expiresAt: grant.expiresAt.toISOString() };
  }

  /** Cada leitura do suporte é auditada e obedece ao mesmo prazo de visibilidade dos participantes. */
  async supportView(actor: Actor, grantId: string): Promise<TrackingSession> {
    const grant = await this.repo.findGrant(grantId);
    if (grant?.grantedToUserId !== actor.userId || grant.expiresAt <= new Date()) throw notFound();
    const row = await this.repo.find(grant.sessionId);
    if (!row) throw notFound();
    await this.audit.record({
      actorUserId: actor.userId,
      actorType: 'admin',
      action: 'tracking_access_read',
      targetType: 'tracking_session',
      targetId: row.id,
      reason: grant.caseReference,
    });
    return { ...(await this.view(actor, row)), canShare: false };
  }

  /** Só quem consentiu envia ou revoga, e enquanto continuar atendendo pelo negócio. */
  private async sharer(actor: Actor, id: string): Promise<SessionRow> {
    const row = await this.repo.find(id);
    if (!row || row.consentGrantedByUserId !== actor.userId) throw notFound();
    await this.assertParticipant(actor, this.sourceOf(row));
    return row;
  }

  private sourceOf(row: SessionRow): TrackingSource {
    if (row.appointmentId) return { appointmentId: row.appointmentId };
    if (row.serviceRequestId) return { serviceRequestId: row.serviceRequestId };
    throw notFound();
  }

  private async assertParticipant(actor: Actor, source: TrackingSource, db?: DbOrTx) {
    if ('appointmentId' in source) {
      const appointment = await this.bookings.find(source.appointmentId, db);
      if (!appointment) throw notFound();
      await this.views.roleOf(actor, appointment, db);
      return;
    }
    const request = await this.requests.find(source.serviceRequestId, db);
    if (!request) throw notFound();
    if (request.customerUserId === actor.userId) return;
    if (!request.businessId) throw notFound();
    const managers = await this.requests.managerIds(request.businessId, db);
    if (!managers.includes(actor.userId)) throw notFound();
  }

  private async view(actor: Actor, row: SessionRow): Promise<TrackingSession> {
    const now = new Date();
    const status = row.status === 'active' && row.expiresAt <= now ? 'expired' : row.status;
    const endedAt = row.endedAt ?? (status === 'expired' ? row.expiresAt : null);
    const accessEnds = endedAt ? endedValues('expired', endedAt).accessExpiresAt : null;
    const visible = !accessEnds || now < accessEnds;
    const point = visible ? await this.repo.lastPoint(row.id) : undefined;
    const since = row.lastPointAt ?? row.startedAt ?? row.createdAt;
    return {
      id: row.id,
      status,
      canShare: status === 'active' && row.consentGrantedByUserId === actor.userId,
      startedAt: (row.startedAt ?? row.createdAt).toISOString(),
      endedAt: endedAt?.toISOString() ?? null,
      expiresAt: row.expiresAt.toISOString(),
      lastPointAt: row.lastPointAt?.toISOString() ?? null,
      stale: status === 'active' && now.getTime() - since.getTime() > STALE_MS,
      position: point
        ? { latitude: point.latitude, longitude: point.longitude, accuracyM: point.accuracyM }
        : null,
    };
  }
}
