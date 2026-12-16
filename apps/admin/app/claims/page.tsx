import { adminClaimSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { ClaimsScreen } from '../../screens/review/ClaimsScreen';

export const metadata: Metadata = { title: 'Reivindicações' };

export default async function ClaimsPage() {
  const access = await requireStaff(routes.claims, ['moderator', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (await getServerApi()).requestPage('/admin/claims', adminClaimSchema);
  return (
    <BackofficeFrame access={access}>
      <ClaimsScreen initial={initial} timeZone={access.me.profile.timezone} />
    </BackofficeFrame>
  );
}
