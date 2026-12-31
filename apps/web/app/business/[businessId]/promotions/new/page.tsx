import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadItemForm, loadItems } from '../../../../../lib/api/business';
import { loadMyCredits } from '../../../../../lib/api/credits';
import { loadBusinessPromotions } from '../../../../../lib/api/promotions';
import { getSession } from '../../../../../lib/api/server';
import { routes } from '../../../../../lib/navigation';
import { PromotionFormScreen } from '../../../../../screens/promotions/PromotionFormScreen';
import { ServiceUnavailableScreen } from '../../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Nova promoção' };

export default async function Page({ params }: PageProps<'/business/[businessId]/promotions/new'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const [promotions, items, form, credits] = await Promise.all([
    loadBusinessPromotions(businessId),
    loadItems(businessId),
    loadItemForm(businessId, null),
    loadMyCredits(),
  ]);
  if (promotions.status === 'not_found') notFound();
  if (promotions.status !== 'ok' || items.status !== 'ok' || form.status !== 'ok') {
    return <ServiceUnavailableScreen />;
  }
  return (
    <PromotionFormScreen
      businessId={businessId}
      live={promotions.promotions.filter((item) => item.status === 'active').length}
      items={items.items}
      categories={form.categories}
      credits={credits.status === 'ok' ? credits.credits : null}
    />
  );
}
