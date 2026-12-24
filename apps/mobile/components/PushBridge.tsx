import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { destinationOf, markAlertRead, refreshUnread } from '../lib/alerts';
import { authClient } from '../lib/auth/client';
import { pushStatus, registerDevice } from '../lib/push';
import { useRouter } from '../lib/router';

// Com o app aberto o aviso também aparece.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
});

/** Liga o push à conta: registra o aparelho, atualiza o sino e abre o destino do aviso tocado. */
export function PushBridge() {
  const session = authClient.useSession();
  return session.data ? <Listening /> : null;
}

function Listening() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    void pushStatus().then((status) => (status === 'granted' ? registerDevice() : undefined));
    const received = Notifications.addNotificationReceivedListener(() => {
      void refreshUnread();
    });
    return () => {
      received.remove();
    };
  }, []);

  useEffect(() => {
    if (!response) return;
    const data = response.notification.request.content.data as {
      route?: string | null;
      notificationId?: string;
    };
    Notifications.clearLastNotificationResponse();
    if (data.notificationId) void markAlertRead({ id: data.notificationId, readAt: null });
    router.push(destinationOf(data.route ?? null) ?? '/notifications');
  }, [response, router]);

  return null;
}
