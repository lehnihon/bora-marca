import 'server-only';

import {
  type NotificationItem,
  notificationItemSchema,
  type NotificationPreferences,
  notificationPreferencesSchema,
  type WhatsappLink,
  whatsappLinkSchema,
} from '@bora-marca/contracts';

import { guarded } from './business';
import { serverClient } from './server';

export function loadNotifications() {
  return guarded(
    async (): Promise<{ items: NotificationItem[]; preferences: NotificationPreferences }> => {
      const api = await serverClient();
      const [{ items }, preferences] = await Promise.all([
        api.requestPage('/me/notifications', notificationItemSchema),
        api.request('/me/notification-preferences', notificationPreferencesSchema),
      ]);
      return { items, preferences };
    },
  );
}

export function loadWhatsappLink(slug: string, item?: string) {
  return guarded(async (): Promise<{ link: WhatsappLink }> => {
    const api = await serverClient();
    const query = item ? `?${new URLSearchParams({ item }).toString()}` : '';
    const path = `/profiles/${encodeURIComponent(slug)}/whatsapp${query}`;
    return { link: await api.request(path, whatsappLinkSchema) };
  });
}
