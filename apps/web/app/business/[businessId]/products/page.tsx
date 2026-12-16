import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadProducts } from '../../../../lib/api/business';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ProductsScreen } from '../../../../screens/business/ProductsScreen';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Produtos' };

export default async function Page({ params }: PageProps<'/business/[businessId]/products'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadProducts(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return <ProductsScreen businessId={businessId} products={data.products} />;
}
