import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import type { OrderNotice } from '../notifications/events.js';
import { OutboxRepository } from '../notifications/outbox.repository.js';
import type { OrderRow } from './order.repository.js';

/** Eventos `order.*` pela outbox: falha de envio não trava o pedido. */
@Injectable()
export class OrderNotices {
  constructor(@Inject(OutboxRepository) private readonly outbox: OutboxRepository) {}

  async send(
    kind: OrderNotice,
    row: OrderRow,
    recipients: readonly string[],
    tx: DbOrTx,
  ): Promise<void> {
    for (const recipientUserId of new Set(recipients)) {
      await this.outbox.append(
        {
          type: `order.${kind}`,
          orderId: row.id,
          orderNumber: row.orderNumber,
          recipientUserId,
          businessName: row.businessNameSnapshot,
          cityId: row.cityId,
          version: row.version,
        },
        tx,
      );
    }
  }
}
