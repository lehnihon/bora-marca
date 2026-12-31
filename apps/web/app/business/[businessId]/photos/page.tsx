import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { PageHeading } from '../../../../components/PageHeading';
import { loadBusinessEdit } from '../../../../lib/api/business';
import { GalleryForm } from '../../../../screens/business/GalleryForm';
import { LogoForm } from '../../../../screens/business/LogoForm';
import { getSession } from '../../../../lib/api/server';
import { routes } from '../../../../lib/navigation';
import { ServiceUnavailableScreen } from '../../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Capa e galeria' };

export default async function Page({ params }: PageProps<'/business/[businessId]/photos'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.business)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadBusinessEdit(businessId);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeading back={`${routes.business}/${businessId}`} title="Capa e galeria" />
      <LogoForm businessId={businessId} businessName={data.business.name} initial={data.logo} />
      <GalleryForm
        businessId={businessId}
        businessName={data.business.name}
        initial={data.gallery}
      />
    </div>
  );
}
