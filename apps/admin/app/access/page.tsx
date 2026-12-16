import { adminRoleAssignmentSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { AccessScreen } from '../../screens/access/AccessScreen';

export const metadata: Metadata = { title: 'Acessos administrativos' };

/** Só `admin`: o guard decide a moldura; a API revalida o papel ao listar e ao mutar. */
export default async function AccessPage() {
  const access = await requireStaff(routes.access, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).requestPage('/admin/role-assignments?limit=50', adminRoleAssignmentSchema);
  return (
    <BackofficeFrame access={access}>
      <AccessScreen initial={initial} timeZone={access.me.profile.timezone} />
    </BackofficeFrame>
  );
}
