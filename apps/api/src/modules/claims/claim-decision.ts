import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import { OutboxRepository } from '../notifications/outbox.repository.js';
import { type ClaimRow, ClaimsRepository } from './claims.repository.js';

interface Decider {
  readonly userId: string;
  readonly type: 'user' | 'admin';
  readonly reason?: string | undefined;
}

/**
 * Aprovação e rejeição numa transação só (DATABASE_SCHEMA §8.1): claim, vínculo de `owner`, estado do negócio e
 * auditoria mudam juntos. Quem chama já travou o claim.
 */
@Injectable()
export class ClaimDecision {
  constructor(
    @Inject(ClaimsRepository) private readonly repo: ClaimsRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(OutboxRepository) private readonly outbox: OutboxRepository,
  ) {}

  async approve(claim: ClaimRow, by: Decider, tx: DbOrTx): Promise<ClaimRow> {
    const now = new Date();
    await this.repo.grantOwnership(claim.businessId, claim.claimantUserId, tx);
    await this.repo.setClaimState(claim.businessId, 'claimed', tx);
    return this.close(claim, 'approved', by, now, tx);
  }

  async reject(claim: ClaimRow, by: Decider, tx: DbOrTx): Promise<ClaimRow> {
    await this.repo.setClaimState(claim.businessId, 'unclaimed', tx);
    return this.close(claim, 'rejected', by, new Date(), tx);
  }

  private async close(
    claim: ClaimRow,
    status: 'approved' | 'rejected',
    by: Decider,
    now: Date,
    tx: DbOrTx,
  ): Promise<ClaimRow> {
    const reviewed = by.type === 'admin';
    const after = await this.repo.update(
      claim,
      {
        status,
        decidedAt: now,
        reviewerUserId: reviewed ? by.userId : null,
        decisionReason: by.reason ?? null,
        appealDecidedAt: claim.appealedAt ? now : null,
      },
      tx,
    );
    await this.audit.record(
      {
        actorUserId: by.userId,
        actorType: by.type,
        action: `claim_${status}`,
        targetType: 'business_claim',
        targetId: claim.id,
        before: { status: claim.status },
        after: { status, businessId: claim.businessId },
        reason: by.reason,
      },
      tx,
    );
    const business = await this.repo.business(claim.businessId, tx);
    if (business) {
      await this.outbox.append(
        {
          type: `claim.${status}`,
          claimId: claim.id,
          recipientUserId: claim.claimantUserId,
          businessName: business.name,
          cityId: business.cityId,
          version: after.version,
        },
        tx,
      );
    }
    return after;
  }
}
