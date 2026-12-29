import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadFavorites, loadFirstCity, loadLevel } from '../../lib/api/client-app';
import { loadMyCredits } from '../../lib/api/credits';
import { loadMyPlan } from '../../lib/api/plan';
import { loadViewerOrigin } from '../../lib/api/viewer-origin';
import { getCustomerSession } from '../../lib/api/account';
import { routes } from '../../lib/navigation';
import { AccountScreen } from '../../screens/account/AccountScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Sua conta' };

/** Guard server-side: a sessão é conferida na API antes de renderizar dados da conta. */
export default async function AccountPage() {
  const session = await getCustomerSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.account)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  // Sem o plano a conta continua utilizável; só o selo deixa de aparecer.
  const plan = await loadMyPlan();
  const credits = await loadMyCredits();
  const level = await loadLevel();
  const favorites = await loadFavorites();
  const city = await loadFirstCity();
  const located = (await loadViewerOrigin()) !== undefined;
  return (
    <AccountScreen
      location={city ? { city, located } : null}
      me={session.me}
      level={level}
      favorites={favorites.length}
      plan={plan.status === 'ok' ? plan.plan : null}
      credits={credits.status === 'ok' ? credits.credits : null}
    />
  );
}
