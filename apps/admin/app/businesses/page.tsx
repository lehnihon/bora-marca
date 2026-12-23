import { adminBusinessSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { BusinessApprovalsScreen } from '../../screens/review/BusinessApprovalsScreen';

export const metadata: Metadata = { title: 'Perfis novos' };

export default async function BusinessesPage() {
  const access = await requireStaff(routes.businesses, ['moderator', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).requestPage('/admin/businesses/pending', adminBusinessSchema);
  return (
    <BackofficeFrame access={access}>
      <BusinessApprovalsScreen initial={initial} timeZone={access.me.profile.timezone} />
    </BackofficeFrame>
  );
}
