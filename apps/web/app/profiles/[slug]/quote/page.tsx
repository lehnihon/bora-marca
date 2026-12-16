import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadRequestOptions } from '../../../../lib/api/requests';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { OwnBusinessScreen } from '../../../../screens/requests/OwnBusinessScreen';
import { RequestFormScreen } from '../../../../screens/requests/RequestFormScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Pedir orçamento' };

export default async function Page({ params }: PageProps<'/profiles/[slug]/quote'>) {
  const { slug } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/quote`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadRequestOptions(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return data.options ? <RequestFormScreen options={data.options} /> : <OwnBusinessScreen />;
}
