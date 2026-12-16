import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { loadUnclaimedProfile } from '../../../../lib/api/profiles';
import { ProfileRequestScreen } from '../../../../screens/claims/ProfileRequestScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Corrigir ou remover', robots: { index: false } };

export default async function Page({ params }: PageProps<'/profiles/[slug]/request'>) {
  const { slug } = await params;
  const data = await loadUnclaimedProfile(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ProfileRequestScreen slug={data.profile.slug} name={data.profile.name} />;
}
