import { type NotificationItem, unreadCountSchema } from '@bora-marca/contracts';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { z } from 'zod';

import { api } from './api/client';

const REFRESH_EVERY_MS = 60_000;
const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const APPOINTMENT = new RegExp(`^/appointments/(${ID})$`, 'i');
const REQUEST = new RegExp(`^/requests/(${ID})$`, 'i');
const ORDER = new RegExp(`^/orders/(${ID})$`, 'i');
const BUSINESS = new RegExp(`^/business/(${ID})$`, 'i');
const AGENDA = new RegExp(`^/business/(${ID})/agenda$`, 'i');
const CLAIM = new RegExp(`^/claims/(${ID})$`, 'i');
const OPPORTUNITIES = new RegExp(`^/business/(${ID})/opportunities$`, 'i');
const REVIEWS = /^\/profiles\/([a-z0-9-]+)\/reviews$/;

/** Só destinos conhecidos do app abrem; qualquer outro caminho do aviso fica como texto. */
export function destinationOf(route: string | null) {
  if (!route) return null;
  const appointment = APPOINTMENT.exec(route)?.[1];
  if (appointment) {
    return {
      pathname: '/appointments/[appointmentId]',
      params: { appointmentId: appointment },
    } as const;
  }
  const request = REQUEST.exec(route)?.[1];
  if (request)
    return { pathname: '/requests/[requestId]', params: { requestId: request } } as const;
  const business = OPPORTUNITIES.exec(route)?.[1];
  if (business) {
    return { pathname: '/opportunities/[businessId]', params: { businessId: business } } as const;
  }
  const own = BUSINESS.exec(route)?.[1];
  if (own) return { pathname: '/pro/[businessId]', params: { businessId: own } } as const;
  const agenda = AGENDA.exec(route)?.[1];
  if (agenda) return { pathname: '/agenda/[businessId]', params: { businessId: agenda } } as const;
  const order = ORDER.exec(route)?.[1];
  if (order) return { pathname: '/orders/[orderId]', params: { orderId: order } } as const;
  const claim = CLAIM.exec(route)?.[1];
  if (claim) return { pathname: '/claims/[claimId]', params: { claimId: claim } } as const;
  if (route === '/account/plan') return { pathname: '/plan' } as const;
  const reviewed = REVIEWS.exec(route)?.[1];
  if (reviewed)
    return { pathname: '/profiles/[slug]', params: { slug: reviewed, tab: 'reviews' } } as const;
  return null;
}

/** Quantos avisos faltam ler: um só número para todos os sinos da tela. */
let unread = 0;
/** Ligado por instantes quando o número sobe: é a hora de o sino tocar. */
let ringing = false;
let calm: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const RING_MS = 1500;

function notify() {
  for (const listener of listeners) listener();
}

function setUnread(count: number) {
  if (count === unread) return;
  if (count > unread) {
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

/** Falha de rede mantém o último número: o sino não é lugar de erro. */
export async function refreshUnread(): Promise<void> {
  try {
    setUnread((await api.request('/me/notifications/unread-count', unreadCountSchema)).count);
  } catch {
    // Tenta de novo no próximo foco ou intervalo.
  }
}

export async function markAlertRead(item: Pick<NotificationItem, 'id' | 'readAt'>) {
  if (item.readAt) return;
  try {
    await api.request(`/me/notifications/${item.id}/read`, z.object({ id: z.string() }), {
      method: 'POST',
    });
  } catch {
    return;
  }
  await refreshUnread();
}

export async function markAllAlertsRead() {
  await api.request('/me/notifications/read-all', unreadCountSchema, { method: 'POST' });
  await refreshUnread();
}

export function useRinging(): boolean {
  return useSyncExternalStore(subscribe, () => ringing);
}

/** Com o app aberto, confere de tempos em tempos. */
export function useUnreadCount(enabled: boolean): number {
  const count = useSyncExternalStore(subscribe, () => unread);
  useEffect(() => {
    if (!enabled) {
      setUnread(0);
      return;
    }
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refreshUnread();
    }, REFRESH_EVERY_MS);
    return () => {
      clearInterval(timer);
    };
  }, [enabled]);
  return count;
}
