import { Inject, Injectable } from '@nestjs/common';
import type { AdminDispute, DisputeSource, ResolveDispute } from '@bora-marca/contracts';

import { conflict, notFound } from '../../common/errors.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { DisputeRepository } from './dispute.repository.js';

/** Suporte decide contestações de conclusão (TASK-009/TASK-011): sem editar pagamento, nota nem histórico. */
@Injectable()
export class DisputeService {
  constructor(
    @Inject(DisputeRepository) private readonly repo: DisputeRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async queue(): Promise<AdminDispute[]> {
    const rows = await this.repo.open();
    return rows.map((row) => ({
      sourceType: row.sourceType,
      sourceId: row.sourceId,
      businessName: row.businessName,
      openedBy: row.openedByUserId === row.customerUserId ? 'customer' : 'provider',
      reason: row.reason ?? '',
      openedAt: row.openedAt.toISOString(),
      completedAt: row.completedAt?.toISOString() ?? null,
    }));
  }

  async resolve(
    actor: Actor,
    type: DisputeSource,
    id: string,
    input: ResolveDispute,
  ): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      const row = await this.repo.lock(type, id, tx);
      if (!row) throw notFound();
      if (row.disputeOpenedAt === null || row.completionReversedAt !== null) {
        throw conflict('Esta contestação já foi decidida ou não está aberta.');
      }
      if (input.decision === 'dismiss') {
        await this.repo.dismiss(type, id, actor.userId, input.reason, tx);
      } else {
        await this.repo.invalidate(type, id, actor.userId, input.reason, tx);
      }
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: input.decision === 'dismiss' ? 'dispute_dismissed' : 'completion_reversed',
          targetType: type,
          targetId: id,
        },
        tx,
      );
    });
    return { id };
  }
}
