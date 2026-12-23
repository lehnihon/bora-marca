import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadNotifications } from '../../lib/api/notifications';
import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';
import { NotificationsScreen } from '../../screens/notifications/NotificationsScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Alertas' };

export default async function Page() {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(routes.notifications)}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadNotifications();
  if (data.status !== 'ok') return <ServiceUnavailableScreen />;
  return (
    <NotificationsScreen
      items={data.items}
      preferences={data.preferences}
      professional={session.me.accountType === 'professional'}
    />
  );
}
