import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import type { RequestNotice } from '../notifications/events.js';
import { OutboxRepository } from '../notifications/outbox.repository.js';
import type { RequestRow } from './request.repository.js';

/** Eventos `quote_request.*` pela outbox: falha de envio não trava o estado do pedido. */
@Injectable()
export class RequestNotices {
  constructor(@Inject(OutboxRepository) private readonly outbox: OutboxRepository) {}

  async send(
    kind: RequestNotice,
    row: RequestRow,
    recipients: readonly string[],
    tx: DbOrTx,
    /** No pedido aberto, o negócio de que o aviso trata; `invitee` leva à caixa de oportunidades. */
    about?: { readonly businessName: string; readonly inviteeBusinessId?: string },
  ): Promise<void> {
    for (const recipientUserId of new Set(recipients)) {
      await this.outbox.append(
        {
          type: `quote_request.${kind}`,
          requestId: row.id,
          recipientUserId,
          businessName: about?.businessName ?? row.businessNameSnapshot ?? 'Pedido aberto',
          ...(about?.inviteeBusinessId ? { inviteeBusinessId: about.inviteeBusinessId } : {}),
          categoryName: row.categoryNameSnapshot,
          cityId: row.cityId,
          version: row.version,
        },
        tx,
      );
    }
  }
}
