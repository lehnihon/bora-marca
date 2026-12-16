import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadBusinessProfile, loadUnclaimedProfile } from '../../../lib/api/profiles';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { BusinessProfileScreen } from '../../../screens/profiles/BusinessProfileScreen';
import { UnclaimedProfileScreen } from '../../../screens/profiles/UnclaimedProfileScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

/** Só a página pública (plano profissional vigente) é indexada. */
export async function generateMetadata({
  params,
}: PageProps<'/profiles/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadBusinessProfile(slug, true);
  if (data.status !== 'ok') return { title: 'Perfil', robots: { index: false } };
  const { name, description, cityName, categories } = data.profile;
  const summary = description ?? `${categories.join(', ')} em ${cityName}.`;
  return { title: name, description: summary, openGraph: { title: name, description: summary } };
}

export default async function Page({ params }: PageProps<'/profiles/[slug]'>) {
  const { slug } = await params;
  const session = await getSession();
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const visitor = session.status === 'anonymous';

  const data = await loadBusinessProfile(slug, visitor);
  if (data.status === 'ok') {
    return <BusinessProfileScreen profile={data.profile} visitor={visitor} />;
  }
  if (data.status !== 'not_found') return <ServiceUnavailableScreen />;

  const unclaimed = await loadUnclaimedProfile(slug);
  if (unclaimed.status === 'ok') return <UnclaimedProfileScreen profile={unclaimed.profile} />;
  if (unclaimed.status !== 'not_found') return <ServiceUnavailableScreen />;
  // Para o visitante, um perfil gratuito é indistinguível de um inexistente até entrar.
  if (visitor) redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}`)}`);
  notFound();
}
