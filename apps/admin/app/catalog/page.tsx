import { adminDirectorySchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { DirectoryScreen } from '../../screens/catalog/DirectoryScreen';

export const metadata: Metadata = { title: 'Cidades e categorias' };

export default async function CatalogPage() {
  const access = await requireStaff(routes.catalog, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (await getServerApi()).request('/admin/directory', adminDirectorySchema);
  return (
    <BackofficeFrame access={access}>
      <DirectoryScreen initial={initial} />
    </BackofficeFrame>
  );
}
