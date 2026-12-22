import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import { OutboxRepository } from '../notifications/outbox.repository.js';
import { type SessionRow, TrackingRepository } from './tracking.repository.js';

/**
 * Eventos `tracking.*` pela outbox, sem coordenadas. O início não tem evento próprio: o aviso de "a caminho" do
 * agendamento ou do pedido já o cobre.
 */
@Injectable()
export class TrackingNotices {
  constructor(
    @Inject(TrackingRepository) private readonly repo: TrackingRepository,
    @Inject(OutboxRepository) private readonly outbox: OutboxRepository,
  ) {}

  async send(kind: 'arrived' | 'ended', row: SessionRow, tx: DbOrTx): Promise<void> {
    const facts = await this.repo.noticeFacts(row, tx);
    const sourceId = row.appointmentId ?? row.serviceRequestId;
    if (!facts || !sourceId) return;
    // Chegada interessa ao cliente; o fim antecipado, também a quem compartilhava.
    const recipients =
      kind === 'arrived'
        ? [facts.customerUserId]
        : [facts.customerUserId, row.consentGrantedByUserId];
    for (const recipientUserId of new Set(recipients)) {
      if (!recipientUserId) continue;
      await this.outbox.append(
        {
          type: `tracking.${kind}`,
          sourceType: row.appointmentId ? 'appointment' : 'service_request',
          sourceId,
          recipientUserId,
          businessName: facts.businessName ?? 'Pedido de serviço',
          cityId: facts.cityId,
          version: row.version,
        },
        tx,
      );
    }
  }
}
