import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { loadProductForm } from '../../../../../lib/api/business';
import { getSession } from '../../../../../lib/api/server';
import { routes } from '../../../../../lib/navigation';
import { ProductFormScreen } from '../../../../../screens/business/ProductFormScreen';
import { ServiceUnavailableScreen } from '../../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Editar produto' };

export default async function Page({
  params,
}: PageProps<'/business/[businessId]/products/[productId]'>) {
  const { businessId, productId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadProductForm(businessId, productId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <ProductFormScreen
      businessId={businessId}
      product={data.product}
      categories={data.categories}
    />
  );
}
