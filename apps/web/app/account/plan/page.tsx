import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadPlanOffers } from '../../../lib/api/billing';
import { loadManagedBusinesses } from '../../../lib/api/business';
import { loadMyPlan } from '../../../lib/api/plan';
import { getSession } from '../../../lib/api/server';
import { routes } from '../../../lib/navigation';
import { PlanScreen } from '../../../screens/account/PlanScreen';
import { ServiceUnavailableScreen } from '../../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Planos' };

export default async function PlanPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.plans)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const [offers, plan, businesses, query] = await Promise.all([
    loadPlanOffers(),
    loadMyPlan(),
    loadManagedBusinesses(),
    searchParams,
  ]);
  if (offers.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <PlanScreen
      accountType={session.me.accountType}
      offers={offers.offers}
      plan={plan.status === 'ok' ? plan.plan : null}
      businesses={businesses ?? []}
      justPaid={query.checkout === 'done'}
    />
  );
}
