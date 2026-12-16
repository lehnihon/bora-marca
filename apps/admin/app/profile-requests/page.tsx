import { adminProfileRequestSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { ProfileRequestsScreen } from '../../screens/review/ProfileRequestsScreen';

export const metadata: Metadata = { title: 'Correções e remoções' };

export default async function ProfileRequestsPage() {
  const access = await requireStaff(routes.profileRequests, ['moderator', 'admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).requestPage('/admin/profile-requests', adminProfileRequestSchema);
  return (
    <BackofficeFrame access={access}>
      <ProfileRequestsScreen initial={initial} timeZone={access.me.profile.timezone} />
    </BackofficeFrame>
  );
}
