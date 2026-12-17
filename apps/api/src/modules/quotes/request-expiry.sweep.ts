import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import type { Sweep } from '../notifications/sweep.js';
import { categoryScope } from './category-scope.js';
import { InvitationRepository } from './invitation.repository.js';
import { NEGOTIATING } from './request-lifecycle.js';
import { RequestNotices } from './request-notices.js';
import { RequestRepository } from './request.repository.js';

/** Vence propostas e pedidos e libera a onda padrão de pedidos abertos; repetir não tem efeito. */
@Injectable()
export class RequestExpirySweep implements Sweep {
  constructor(
    @Inject(RequestRepository) private readonly repo: RequestRepository,
    @Inject(InvitationRepository) private readonly invitations: InvitationRepository,
    @Inject(RequestNotices) private readonly notices: RequestNotices,
  ) {}

  async run(now: Date): Promise<void> {
    await this.repo.transaction(async (tx) => {
      for (const quote of await this.repo.overdueQuotes(now, tx)) {
        await this.repo.closeQuotes(quote.requestId, 'expired', null, tx, quote.id);
      }
      for (const row of await this.repo.dueExpiry(now, tx)) {
        const expired = await this.repo.update(row, { status: 'expired' }, tx);
        await this.repo.history(
          { serviceRequestId: row.id, fromStatus: row.status, toStatus: 'expired' },
          tx,
        );
        await this.repo.closeQuotes(row.id, 'expired', null, tx);
        await this.invitations.close(row.id, 'expired', null, tx);
        await this.notices.send('expired', expired, [row.customerUserId], tx);
      }
      await this.releaseWave(now, tx);
    });
  }

  /** Revalida o pedido e a elegibilidade antes de avisar: nada obsoleto é enviado. */
  private async releaseWave(now: Date, tx: DbOrTx): Promise<void> {
    const due = await this.invitations.due(now, tx);
    if (due.length === 0) return;
    const all = await this.invitations.serviceCategories(tx);
    for (const requestId of new Set(due.map((item) => item.serviceRequestId))) {
      const row = await this.repo.lock(requestId, tx);
      const mine = due.filter((item) => item.serviceRequestId === requestId);
      if (!row || !NEGOTIATING.includes(row.status) || row.expiresAt <= now) {
        for (const item of mine) await this.invitations.move(item, 'cancelled', null, tx);
        continue;
      }
      const { below, above } = categoryScope(all, row.categoryId);
      const eligible = await this.invitations.eligible(
        row.cityId,
        below,
        above,
        row.customerUserId,
        tx,
      );
      for (const item of mine) {
        const business = eligible.find((found) => found.id === item.businessId);
        await this.invitations.move(item, business ? 'invited' : 'cancelled', null, tx);
        if (!business) continue;
        await this.notices.send('invited', row, await this.repo.managerIds(business.id, tx), tx, {
          businessName: business.name,
          inviteeBusinessId: business.id,
        });
      }
    }
  }
}
