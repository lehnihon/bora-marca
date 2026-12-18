import { Inject, Injectable, Logger } from '@nestjs/common';

import type { Sweep } from '../notifications/sweep.js';
import { EntitlementService } from '../plans/entitlement.service.js';
import { categoryScope } from './category-scope.js';
import { InvitationRepository } from './invitation.repository.js';
import { coveredBy } from './neighborhood-coverage.js';
import { RequestNotices } from './request-notices.js';
import { RequestRepository } from './request.repository.js';

export const FANOUT_BATCH = 100;

/**
 * Convida todos os elegíveis de um pedido aberto, um lote por transação. Retomar depois de uma falha só convida
 * quem falta, e a marca de concluído entra junto do último lote.
 */
@Injectable()
export class OpenRequestFanOutSweep implements Sweep {
  private readonly logger = new Logger('OpenRequestFanOut');

  constructor(
    @Inject(RequestRepository) private readonly repo: RequestRepository,
    @Inject(InvitationRepository) private readonly invitations: InvitationRepository,
    @Inject(RequestNotices) private readonly notices: RequestNotices,
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
  ) {}

  async run(now: Date): Promise<void> {
    for (const id of await this.repo.pendingFanOut(now)) {
      try {
        while (await this.batch(id, now)) {
          // Próximo lote do mesmo pedido.
        }
      } catch (error) {
        // Um pedido com problema não segura os demais; a próxima varredura tenta de novo.
        this.logger.error(`${id} failed: ${error instanceof Error ? error.name : 'unknown'}`);
      }
    }
  }

  /** Devolve `true` enquanto ainda houver convites a criar. */
  private batch(id: string, now: Date): Promise<boolean> {
    return this.repo.transaction(async (tx) => {
      const row = await this.repo.lockFanOut(id, now, tx);
      if (!row?.fanOutNeighborhoodId) return false;
      const neighborhood = await this.invitations.neighborhoodById(row.fanOutNeighborhoodId, tx);
      if (!neighborhood) return false;
      const all = await this.invitations.serviceCategories(tx);
      const { below, above } = categoryScope(all, row.categoryId);
      const found = await this.invitations.eligible(
        row.cityId,
        below,
        above,
        row.customerUserId,
        tx,
      );
      const areas = await this.invitations.areas(
        found.map((item) => item.id),
        tx,
      );
      const covered = coveredBy(found, areas, row.cityId, neighborhood);
      // Onda materializada pelo plano vigente: sem nenhum prioritário, todos já recebem.
      const { priority, delayMs } = await this.entitlements.quoteLead(
        covered.map((item) => item.id),
      );
      const invited = await this.invitations.invitedIds(row.id, tx);
      const missing = covered.filter((item) => !invited.has(item.id));
      const batch = missing.slice(0, FANOUT_BATCH);
      const later = new Date(row.createdAt.getTime() + delayMs);
      const waits = (businessId: string) => priority.size > 0 && !priority.has(businessId);
      await this.invitations.invite(
        row.id,
        batch.map((item) => ({
          businessId: item.id,
          wave: priority.has(item.id) ? 'priority' : 'standard',
          status: waits(item.id) ? 'scheduled' : 'invited',
          availableAt: waits(item.id) ? later : now,
        })),
        tx,
      );
      for (const business of batch.filter((item) => !waits(item.id))) {
        await this.notices.send('invited', row, await this.repo.managerIds(business.id, tx), tx, {
          businessName: business.name,
          inviteeBusinessId: business.id,
        });
      }
      if (missing.length > batch.length) return true;
      await this.repo.update(row, { fannedOutAt: now }, tx);
      return false;
    });
  }
}
