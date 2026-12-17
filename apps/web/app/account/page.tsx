import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadMyCredits } from '../../lib/api/credits';
import { loadMyPlan } from '../../lib/api/plan';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { AccountScreen } from '../../screens/account/AccountScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Sua conta' };

/** Guard server-side: a sessão é conferida na API antes de renderizar dados da conta. */
export default async function AccountPage() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.account)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  // Sem o plano a conta continua utilizável; só o selo deixa de aparecer.
  const plan = await loadMyPlan();
  const credits = await loadMyCredits();
  return (
    <AccountScreen
      me={session.me}
      plan={plan.status === 'ok' ? plan.plan : null}
      credits={credits.status === 'ok' ? credits.credits : null}
    />
  );
}
