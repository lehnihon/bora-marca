import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadUnclaimedProfile } from '../../../../lib/api/profiles';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ClaimStartScreen } from '../../../../screens/claims/ClaimStartScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Reivindicar perfil', robots: { index: false } };

export default async function Page({ params }: PageProps<'/profiles/[slug]/claim'>) {
  const { slug } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/claim`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  if (session.me.accountType !== 'professional') redirect(`/profiles/${slug}`);
  const data = await loadUnclaimedProfile(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ClaimStartScreen slug={data.profile.slug} name={data.profile.name} />;
}
