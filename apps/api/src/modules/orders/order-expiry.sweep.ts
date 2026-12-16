import { Inject, Injectable } from '@nestjs/common';

import type { Sweep } from '../notifications/sweep.js';
import { OrderNotices } from './order-notices.js';
import { OrderRepository } from './order.repository.js';

/** Pedido sem resposta vence no prazo mostrado ao cliente; repetir não tem efeito. */
@Injectable()
export class OrderExpirySweep implements Sweep {
  constructor(
    @Inject(OrderRepository) private readonly repo: OrderRepository,
    @Inject(OrderNotices) private readonly notices: OrderNotices,
  ) {}

  async run(now: Date): Promise<void> {
    await this.repo.transaction(async (tx) => {
      for (const row of await this.repo.dueExpiry(now, tx)) {
        const expired = await this.repo.update(row, { status: 'expired' }, tx);
        await this.repo.history(
          { orderId: row.id, fromStatus: row.status, toStatus: 'expired' },
          tx,
        );
        await this.notices.send('expired', expired, [row.customerUserId], tx);
      }
    });
  }
}
