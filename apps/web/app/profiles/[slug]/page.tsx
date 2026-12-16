import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { loadUnclaimedProfile } from '../../../lib/api/profiles';
import { UnclaimedProfileScreen } from '../../../screens/profiles/UnclaimedProfileScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

/** Informação não verificada não é indexada. */
export const metadata: Metadata = { title: 'Perfil', robots: { index: false } };

export default async function Page({ params }: PageProps<'/profiles/[slug]'>) {
  const { slug } = await params;
  const data = await loadUnclaimedProfile(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <UnclaimedProfileScreen profile={data.profile} />;
}
