import { Inject, Injectable } from '@nestjs/common';
import type { AdminClaim, ReviewDecision } from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { FieldCrypto } from '../../common/field-crypto.js';
import { notFound } from '../../common/errors.js';
import { PageResult, toPage } from '../../common/page.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { NotificationPipeline } from '../notifications/notification-pipeline.js';
import { invalidCursor } from '../businesses/location/neighborhoods.errors.js';
import { ClaimDecision } from './claim-decision.js';
import { claimNotActive, ownClaim } from './claims.errors.js';
import { type ClaimRow, ClaimsRepository } from './claims.repository.js';

/** Fila e decisão do revisor (FR-CLAIM-008/009). */
@Injectable()
export class ClaimReviewService {
  private readonly crypto: FieldCrypto;

  constructor(
    @Inject(ClaimsRepository) private readonly repo: ClaimsRepository,
    @Inject(ClaimDecision) private readonly decision: ClaimDecision,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(NotificationPipeline) private readonly notifications: NotificationPipeline,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.crypto = new FieldCrypto(config.authSecret);
  }

  async queue(limit: number, cursor: string | undefined): Promise<PageResult<AdminClaim>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.queue(limit, after);
    const page = toPage(rows, limit, ({ claim }) => ({ at: claim.createdAt, id: claim.id }));
    const items = await Promise.all(page.items.map(({ claim }) => this.toDto(claim, false)));
    return new PageResult(items, page.page);
  }

  /** Abrir o detalhe revela CNPJ e evidência, então o acesso fica auditado. */
  async detail(actor: Actor, claimId: string): Promise<AdminClaim> {
    const claim = await this.repo.find(claimId);
    if (!claim) throw notFound();
    await this.audit.record({
      actorUserId: actor.userId,
      actorType: 'admin',
      action: 'claim_evidence_viewed',
      targetType: 'business_claim',
      targetId: claim.id,
    });
    return this.toDto(claim, true);
  }

  async decide(actor: Actor, claimId: string, input: ReviewDecision): Promise<AdminClaim> {
    const claim = await this.repo.transaction(async (tx) => {
      const current = await this.repo.lock(claimId, tx);
      if (!current) throw notFound();
      if (current.claimantUserId === actor.userId) throw ownClaim();
      if (current.status !== 'pending_manual_review') throw claimNotActive();
      const by = { userId: actor.userId, type: 'admin' as const, reason: input.reason };
      return input.decision === 'approve'
        ? this.decision.approve(current, by, tx)
        : this.decision.reject(current, by, tx);
    });
    this.notifications.kick();
    return this.toDto(claim, false);
  }

  private async toDto(claim: ClaimRow, withEvidence: boolean): Promise<AdminClaim> {
    const [business, claimant, evidence] = await Promise.all([
      this.repo.business(claim.businessId),
      this.repo.claimant(claim.claimantUserId),
      withEvidence ? this.repo.latestEvidence(claim.id) : undefined,
    ]);
    if (!business || !claimant) throw notFound();
    return {
      id: claim.id,
      businessName: business.name,
      businessSlug: business.slug,
      status: claim.status,
      claimantName: claimant.name,
      claimantEmail: claimant.email,
      appealReason: claim.appealReason,
      decisionReason: claim.decisionReason,
      createdAt: claim.createdAt.toISOString(),
      evidence:
        evidence?.manualDocumentNumberCiphertext && evidence.manualEvidenceMediaId
          ? {
              cnpj: this.crypto.decrypt(evidence.manualDocumentNumberCiphertext),
              note: evidence.manualEvidenceNote ?? '',
              mediaId: evidence.manualEvidenceMediaId,
            }
          : null,
    };
  }
}
