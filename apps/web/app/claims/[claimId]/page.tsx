import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadClaim } from '../../../lib/api/claims';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { ClaimScreen } from '../../../screens/claims/ClaimScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Reivindicação' };

export default async function Page({ params }: PageProps<'/claims/[claimId]'>) {
  const { claimId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.claims}/${claimId}`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadClaim(claimId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ClaimScreen initial={data.claim} />;
}
