import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadMyCredits } from '../../../../lib/api/credits';
import { loadProducts, loadServiceForm, loadServices } from '../../../../lib/api/business';
import { loadBusinessPromotions } from '../../../../lib/api/promotions';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { PromotionsScreen } from '../../../../screens/promotions/PromotionsScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Promoções' };

export default async function Page({ params }: PageProps<'/business/[businessId]/promotions'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const [promotions, services, products, form, credits] = await Promise.all([
    loadBusinessPromotions(businessId),
    loadServices(businessId),
    loadProducts(businessId),
    loadServiceForm(businessId, null),
    loadMyCredits(),
  ]);
  if (promotions.status === 'not_found') notFound();
  if (
    promotions.status !== 'ok' ||
    services.status !== 'ok' ||
    products.status !== 'ok' ||
    form.status !== 'ok'
  ) {
    return <ServiceUnavailableScreen />;
  }
  return (
    <PromotionsScreen
      businessId={businessId}
      promotions={promotions.promotions}
      services={services.services}
      products={products.products}
      categories={form.categories}
      credits={credits.status === 'ok' ? credits.credits : null}
    />
  );
}
