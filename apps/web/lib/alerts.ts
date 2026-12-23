'use client';

import {
  type NotificationItem,
  notificationItemSchema,
  unreadCountSchema,
} from '@bora-marca/contracts';
import { useSyncExternalStore } from 'react';
import { z } from 'zod';

import { createApiClient } from './api/client';
import { ApiRequestError } from './api/errors';

/** Sem redirecionar no `401`: o sino também aparece em telas abertas a visitantes. */
const api = () => createApiClient({ baseUrl: '/api/v1' });

/** `null` enquanto não se sabe, ou sem sessão. Um só número para todos os sinos. */
let unread: number | null = null;
const listeners = new Set<() => void>();

function setUnread(count: number | null) {
  if (count === unread) return;
  unread = count;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useUnreadCount(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => unread,
    () => null,
  );
}

export async function refreshUnread(): Promise<void> {
  try {
    setUnread((await api().request('/me/notifications/unread-count', unreadCountSchema)).count);
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'unauthenticated') setUnread(null);
  }
}

export async function loadAlerts(query: string): Promise<NotificationItem[]> {
  return (await api().requestPage(`/me/notifications?${query}`, notificationItemSchema)).items;
}

export async function markAlertRead(item: Pick<NotificationItem, 'id' | 'readAt'>) {
  if (item.readAt) return;
  try {
    await api().request(`/me/notifications/${item.id}/read`, z.object({ id: z.string() }), {
      method: 'POST',
    });
  } catch {
    return;
  }
  await refreshUnread();
}

export async function markAllAlertsRead() {
  await api().request('/me/notifications/read-all', unreadCountSchema, { method: 'POST' });
  await refreshUnread();
}
