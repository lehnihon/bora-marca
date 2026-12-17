import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { loadPromotion } from '../../../lib/api/promotions';
import { getSession } from '../../../lib/api/server';
import { PromotionScreen } from '../../../screens/promotions/PromotionScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Promoção' };

/** Pública: o visitante vê só a oferta; perfil completo e denúncia pedem login. */
export default async function Page({ params }: PageProps<'/promotions/[promotionId]'>) {
  const { promotionId } = await params;
  const data = await loadPromotion(promotionId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  const session = await getSession();
  return (
    <PromotionScreen promotion={data.promotion} signedIn={session.status === 'authenticated'} />
  );
}
