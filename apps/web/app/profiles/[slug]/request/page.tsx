import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { loadBusinessProfile, loadUnclaimedProfile } from '../../../../lib/api/profiles';
import { getSession } from '../../../../lib/api/server';
import { ProfileRequestScreen } from '../../../../screens/claims/ProfileRequestScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Corrigir informação', robots: { index: false } };

export default async function Page({ params }: PageProps<'/profiles/[slug]/request'>) {
  const { slug } = await params;
  const data = await loadUnclaimedProfile(slug);
  if (data.status === 'ok') {
    return <ProfileRequestScreen slug={data.profile.slug} name={data.profile.name} />;
  }
  if (data.status !== 'not_found') return <ServiceUnavailableScreen />;

  // Negócio com responsável: quem enxerga a página pode apontar um erro nela (FR-CATALOG-008).
  const session = await getSession();
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const claimed = await loadBusinessProfile(slug, session.status === 'anonymous');
  if (claimed.status === 'not_found') notFound();
  if (claimed.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ProfileRequestScreen slug={claimed.profile.slug} name={claimed.profile.name} claimed />;
}
