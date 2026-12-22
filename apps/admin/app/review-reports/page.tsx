import { adminReviewAppealSchema, adminReviewReportSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';
import { z } from 'zod';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { ReviewReportsScreen } from '../../screens/review/ReviewReportsScreen';

export const metadata: Metadata = { title: 'Avaliações denunciadas' };

export default async function ReviewReportsPage() {
  const access = await requireStaff(routes.reviewReports, ['moderator', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const api = await getServerApi();
  const [initial, appeals] = await Promise.all([
    api.request('/admin/review-reports', z.array(adminReviewReportSchema)),
    api.request('/admin/review-appeals', z.array(adminReviewAppealSchema)),
  ]);
  return (
    <BackofficeFrame access={access}>
      <ReviewReportsScreen initial={initial} appeals={appeals} />
    </BackofficeFrame>
  );
}
