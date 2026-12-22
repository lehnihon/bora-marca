import { Inject, Injectable } from '@nestjs/common';

import type { Sweep } from '../notifications/sweep.js';
import { endedValues } from './tracking-sessions.js';
import { TrackingNotices } from './tracking-notices.js';
import { TrackingRepository } from './tracking.repository.js';

const METADATA_DAYS = 89;

/** Vence sessões em 12 h e apaga pontos e metadados nos prazos; repetir não tem efeito. */
@Injectable()
export class TrackingExpirySweep implements Sweep {
  constructor(
    @Inject(TrackingRepository) private readonly repo: TrackingRepository,
    @Inject(TrackingNotices) private readonly notices: TrackingNotices,
  ) {}

  async run(now: Date): Promise<void> {
    await this.repo.transaction(async (tx) => {
      for (const row of await this.repo.overdue(now, tx)) {
        const ended = await this.repo.update(row.id, endedValues('expired', row.expiresAt), tx);
        await this.notices.send('ended', ended, tx);
      }
      await this.repo.purgePoints(now, tx);
      await this.repo.purgeSessions(new Date(now.getTime() - METADATA_DAYS * 86_400_000), tx);
    });
  }
}
