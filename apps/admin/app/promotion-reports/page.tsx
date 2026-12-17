import { adminPromotionReportSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';
import { z } from 'zod';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { PromotionReportsScreen } from '../../screens/promotions/PromotionReportsScreen';

export const metadata: Metadata = { title: 'Promoções denunciadas' };

export default async function PromotionReportsPage() {
  const access = await requireStaff(routes.promotionReports, ['moderator', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).request('/admin/promotion-reports', z.array(adminPromotionReportSchema));
  return (
    <BackofficeFrame access={access}>
      <PromotionReportsScreen initial={initial} />
    </BackofficeFrame>
  );
}
