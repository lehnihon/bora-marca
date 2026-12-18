import type { AdminAlertModule, AdminAlerts, AdminRole } from '@bora-marca/contracts';
import { Inject, Injectable } from '@nestjs/common';

import type { Actor } from '../authz/actor.js';
import { hasAnyAdminRole } from '../authz/policies.js';
import { AdminAlertsRepository } from './admin-alerts.repository.js';

const REVIEW: readonly AdminRole[] = ['moderator', 'admin'];
const SUPPORT: readonly AdminRole[] = ['support_agent', 'admin'];

/** Pendências por módulo, só dos módulos que o papel de quem pergunta enxerga. */
@Injectable()
export class AdminAlertsService {
  constructor(@Inject(AdminAlertsRepository) private readonly repo: AdminAlertsRepository) {}

  async alerts(actor: Actor): Promise<AdminAlerts> {
    const sources: readonly [AdminAlertModule, readonly AdminRole[], () => Promise<number>][] = [
      ['claims', REVIEW, () => this.repo.claims()],
      ['profile_requests', REVIEW, () => this.repo.profileRequests()],
      ['review_reports', REVIEW, () => this.repo.reviewReports()],
      ['promotion_reports', REVIEW, () => this.repo.promotionReports()],
      ['disputes', SUPPORT, () => this.repo.openDisputes()],
      ['failed_deliveries', SUPPORT, () => this.repo.failedDeliveries()],
    ];
    const items: AdminAlerts['items'] = [];
    for (const [module, roles, count] of sources) {
      if (hasAnyAdminRole(actor, roles)) items.push({ module, pending: await count() });
    }
    return { items };
  }
}
