import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadWhatsappLink } from '../../../../lib/api/notifications';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ContactScreen } from '../../../../screens/profiles/ContactScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Falar no WhatsApp', robots: { index: false } };

export default async function Page({
  params,
  searchParams,
}: PageProps<'/profiles/[slug]/contact'>) {
  const { slug } = await params;
  const { item } = await searchParams;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/contact`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadWhatsappLink(slug, typeof item === 'string' ? item : undefined);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ContactScreen link={data.link} />;
}
