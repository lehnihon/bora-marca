import { Inject, Injectable } from '@nestjs/common';

import type { Sweep } from '../../notifications/sweep.js';
import { AppointmentNotices } from './appointment-notices.js';
import { BookingRepository } from './booking.repository.js';

/** Libera a agenda dos pedidos sem resposta; repetir não tem efeito. */
@Injectable()
export class ExpirySweep implements Sweep {
  constructor(
    @Inject(BookingRepository) private readonly repo: BookingRepository,
    @Inject(AppointmentNotices) private readonly notices: AppointmentNotices,
  ) {}

  async run(now: Date): Promise<void> {
    await this.repo.transaction(async (tx) => {
      await this.repo.expireProposals(now, tx);
      for (const row of await this.repo.dueExpiry(now, tx)) {
        const expired = await this.repo.update(row, { status: 'expired' }, tx);
        await this.repo.history(
          { appointmentId: row.id, fromStatus: row.status, toStatus: 'expired' },
          tx,
        );
        await this.repo.closeProposals(row.id, 'cancelled', null, tx);
        await this.notices.critical('expired', expired, [row.customerUserId], tx);
      }
    });
  }
}
