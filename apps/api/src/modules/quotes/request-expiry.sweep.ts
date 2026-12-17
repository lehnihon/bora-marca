import { Inject, Injectable } from '@nestjs/common';

import type { Sweep } from '../notifications/sweep.js';
import { InvitationRepository } from './invitation.repository.js';
import { RequestNotices } from './request-notices.js';
import { RequestRepository } from './request.repository.js';

/** Vence propostas fora da validade e pedidos sem contratação; repetir não tem efeito. */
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
    });
  }
}
