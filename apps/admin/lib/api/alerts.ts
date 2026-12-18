import 'server-only';

import { type AdminAlertModule, adminAlertsSchema } from '@bora-marca/contracts';

import { routes } from '../navigation';
import { getServerApi } from './server';

/** Rota de cada fila, para o contador aparecer no módulo certo. */
export const ALERT_ROUTES: Record<AdminAlertModule, string> = {
  claims: routes.claims,
  profile_requests: routes.profileRequests,
  review_reports: routes.reviewReports,
  promotion_reports: routes.promotionReports,
  disputes: routes.disputes,
  failed_deliveries: routes.deliveries,
};

/** Pendências por rota. Falhou ou sem papel: vazio, e o módulo segue funcionando sem contador. */
export async function loadAlerts(): Promise<Record<string, number>> {
  try {
    const { items } = await (await getServerApi()).request('/admin/alerts', adminAlertsSchema);
    return Object.fromEntries(items.map((item) => [ALERT_ROUTES[item.module], item.pending]));
  } catch {
    return {};
  }
}
