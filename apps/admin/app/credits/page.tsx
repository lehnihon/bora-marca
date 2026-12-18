import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { CreditsScreen } from '../../screens/credits/CreditsScreen';

export const metadata: Metadata = { title: 'Créditos' };

export default async function CreditsPage() {
  const access = await requireStaff(routes.credits, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  return (
    <BackofficeFrame access={access}>
      <CreditsScreen />
    </BackofficeFrame>
  );
}
