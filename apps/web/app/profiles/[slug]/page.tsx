import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadBusinessProfile, loadUnclaimedProfile } from '../../../lib/api/profiles';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { loadFavorites } from '../../../lib/api/client-app';
import { resolveServerEnv } from '../../../lib/server-env';
import { profileQuery } from '../../../screens/profiles/profile-query';
import { profileMetadata } from '../../../screens/profiles/profile-metadata';
import { BusinessProfileScreen } from '../../../screens/profiles/BusinessProfileScreen';
import { UnclaimedProfileScreen } from '../../../screens/profiles/UnclaimedProfileScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

/** Só a página pública (plano profissional vigente) é indexada. */
export async function generateMetadata({
  params,
}: PageProps<'/profiles/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadBusinessProfile(slug, true);
  const { indexable } = resolveServerEnv(process.env);
  return profileMetadata(slug, data.status === 'ok' ? data.profile : null, indexable);
}

export default async function Page({ params, searchParams }: PageProps<'/profiles/[slug]'>) {
  const { slug } = await params;
  const query = profileQuery(await searchParams);
  const session = await getSession();
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const visitor = session.status === 'anonymous';
  const professional =
    session.status === 'authenticated' && session.me.accountType === 'professional';
  const data = await loadBusinessProfile(slug, visitor);
  if (data.status === 'ok') {
    const { indexable, publicUrl } = resolveServerEnv(process.env);
    return (
      <BusinessProfileScreen
        profile={data.profile}
        visitor={visitor}
        {...query}
        canHire={!professional}
        favorite={!visitor && (await loadFavorites()).some((item) => item.slug === slug)}
        canonicalUrl={indexable ? `${publicUrl}/profiles/${encodeURIComponent(slug)}` : undefined}
      />
    );
  }
  if (data.status !== 'not_found') return <ServiceUnavailableScreen />;
  const unclaimed = await loadUnclaimedProfile(slug);
  if (unclaimed.status === 'ok') {
    return (
      <UnclaimedProfileScreen profile={unclaimed.profile} canClaim={visitor || professional} />
    );
  }
  if (unclaimed.status !== 'not_found') return <ServiceUnavailableScreen />;
  // Para o visitante, um perfil gratuito é indistinguível de um inexistente até entrar.
  if (visitor) redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}`)}`);
  notFound();
}
