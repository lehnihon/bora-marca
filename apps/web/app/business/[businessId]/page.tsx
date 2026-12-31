import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { businessPlanName } from '@bora-marca/contracts';

import { loadBusinessEdit, loadManagedBusinesses } from '../../../lib/api/business';
import { loadLevel } from '../../../lib/api/client-app';
import { loadMyPlan } from '../../../lib/api/plan';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { ProAccount } from '../../../screens/business/ProAccount';
import { BusinessEditScreen } from '../../../screens/business/BusinessEditScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Editar negócio' };

/** O acesso é conferido pela API: sem vínculo de administração, a página não existe. */
export default async function BusinessEditPage({ params }: PageProps<'/business/[businessId]'>) {
  const { businessId } = await params;
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(`${routes.business}/${businessId}`)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const [data, businesses] = await Promise.all([
    loadBusinessEdit(businessId),
    loadManagedBusinesses(),
  ]);
  if (data.status === 'not_found') notFound();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  const plan = await loadMyPlan();
  return (
    <>
      <BusinessEditScreen
        business={data.business}
        businesses={businesses ?? []}
        logo={data.logo}
        level={await loadLevel()}
        planName={plan.status === 'ok' ? businessPlanName(plan.plan, data.business.name) : null}
      />
      <ProAccount />
    </>
  );
}
