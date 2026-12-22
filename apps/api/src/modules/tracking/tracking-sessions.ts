import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import { TrackingNotices } from './tracking-notices.js';
import { TrackingRepository, type TrackingSource } from './tracking.repository.js';

export type TrackingEnd = 'arrived' | 'completed' | 'cancelled' | 'expired';

const HOUR = 3_600_000;
export const MAX_SESSION_MS = 12 * HOUR;

/** Depois do fim: leitura por 15 min; os pontos saem antes das 24 h, com folga para a varredura. */
export const endedValues = (status: TrackingEnd, at: Date) => ({
  status,
  endedAt: at,
  accessExpiresAt: new Date(at.getTime() + 15 * 60_000),
  retentionUntil: new Date(at.getTime() + 23 * HOUR),
});

/** Abre e encerra a sessão dentro da transação da contratação que a originou. */
@Injectable()
export class TrackingSessions {
  constructor(
    @Inject(TrackingRepository) private readonly repo: TrackingRepository,
    @Inject(TrackingNotices) private readonly notices: TrackingNotices,
  ) {}

  start(source: TrackingSource, userId: string, consentVersion: string, tx: DbOrTx) {
    const now = new Date();
    return this.repo.insert(
      {
        ...source,
        status: 'active',
        createdByUserId: userId,
        consentGrantedByUserId: userId,
        consentedAt: now,
        consentVersion,
        startedAt: now,
        expiresAt: new Date(now.getTime() + MAX_SESSION_MS),
      },
      tx,
    );
  }

  async close(source: TrackingSource, status: TrackingEnd, tx: DbOrTx): Promise<void> {
    await this.repo.endOpen(source, endedValues(status, new Date()), tx);
  }

  /** Encerra por chegada e avisa o cliente; sem sessão aberta, não há o que avisar. */
  async arrive(source: TrackingSource, tx: DbOrTx): Promise<void> {
    const open = await this.repo.bySource(source, tx);
    if (open?.status !== 'active') return;
    await this.close(source, 'arrived', tx);
    await this.notices.send('arrived', open, tx);
  }
}
