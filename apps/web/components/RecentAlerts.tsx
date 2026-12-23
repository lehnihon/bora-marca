'use client';

import type { NotificationItem } from '@bora-marca/contracts';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { loadAlerts, useUnreadCount } from '../lib/alerts';
import { routes } from '../lib/navigation';
import { AlertList } from './AlertList';

/** Os três alertas não lidos mais recentes; sem nenhum, o bloco não aparece. */
export function RecentAlerts() {
  const count = useUnreadCount();
  const [items, setItems] = useState<readonly NotificationItem[]>([]);
  useEffect(() => {
    if (!count) return;
    let active = true;
    loadAlerts('limit=3&unread=true').then(
      (next) => {
        if (active) setItems(next);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [count]);
  if (!count || items.length === 0) return null;
  return (
    <section aria-labelledby="alerts-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="alerts-title" className="font-brand text-xl font-semibold text-ink">
          Alertas
        </h2>
        <Link
          href={routes.notifications}
          className="inline-flex min-h-11 items-center font-semibold"
        >
          Ver todos
        </Link>
      </div>
      <AlertList items={items} />
    </section>
  );
}
