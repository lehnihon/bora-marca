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
/** Ligado por instantes quando o número sobe: é a hora de o sino tocar. */
let ringing = false;
let calm: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const RING_MS = 1500;

function notify() {
  for (const listener of listeners) listener();
}

function setUnread(count: number | null) {
  if (count === unread) return;
  if ((count ?? 0) > (unread ?? 0)) {
    ringing = true;
    clearTimeout(calm);
    calm = setTimeout(() => {
      ringing = false;
      notify();
    }, RING_MS);
  }
  unread = count;
  notify();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useRinging(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => ringing,
    () => false,
  );
}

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
