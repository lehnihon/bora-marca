import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadProfileReviews } from '../../../../lib/api/reviews';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ProfileReviewsScreen } from '../../../../screens/reviews/ProfileReviewsScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Avaliações', robots: { index: false } };

export default async function Page({ params }: PageProps<'/profiles/[slug]/reviews'>) {
  const { slug } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`/profiles/${slug}/reviews`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadProfileReviews(slug);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ProfileReviewsScreen reviews={data.reviews} />;
}
