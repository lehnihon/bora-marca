'use client';

import { Bone } from './Skeleton';

import type { NotificationItem } from '@bora-marca/contracts';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { loadAlerts, refreshUnread, useRinging, useUnreadCount } from '../lib/alerts';
import { cn } from '../lib/cn';
import { routes } from '../lib/navigation';
import { AlertList } from './AlertList';
import { BellIcon } from './icons';

const REFRESH_EVERY_MS = 60_000;

const button =
  'relative flex size-11 shrink-0 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * Sino com o número de não lidos; só aparece com sessão. No celular leva à caixa; no computador (`panel`)
 * abre os últimos alertas ali mesmo.
 */
export function AlertBell({
  panel = false,
  inverse = false,
}: {
  readonly panel?: boolean;
  readonly inverse?: boolean;
}) {
  const pathname = usePathname();
  const count = useUnreadCount();
  const ringing = useRinging();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [items, setItems] = useState<readonly NotificationItem[] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  // Trocar de página fecha o painel.
  const open = openAt === pathname;

  useEffect(() => {
    void refreshUnread();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void refreshUnread();
    }, REFRESH_EVERY_MS);
    return () => {
      clearInterval(timer);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    void loadAlerts('limit=5').then(setItems, () => {
      setItems([]);
    });
    const close = (event: Event) => {
      const escape = event instanceof KeyboardEvent && event.key === 'Escape';
      const outside = event.type === 'pointerdown' && !root.current?.contains(event.target as Node);
      if (escape || outside) setOpenAt(null);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [open, count]);

  if (count === null) return null;
  const label = count > 0 ? `Alertas, ${String(count)} não lidos` : 'Alertas';
  const content = (
    <>
      <span className={cn('flex', ringing && 'bell-swing')}>
        <BellIcon />
      </span>
      {count > 0 ? (
        <span
          aria-hidden
          className={cn(
            'absolute top-0 right-0 min-w-5 rounded-full bg-action-accent px-1 text-center text-xs font-semibold text-ink',
            ringing && 'bell-pop',
          )}
        >
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </>
  );
  const color = inverse ? 'text-inverse' : 'text-brand-primary';

  if (!panel) {
    return (
      <Link href={routes.notifications} aria-label={label} className={cn(button, color)}>
        {content}
      </Link>
    );
  }
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        className={cn(button, color, open && 'bg-subtle')}
        onClick={() => {
          setOpenAt(open ? null : pathname);
        }}
      >
        {content}
      </button>
      {open ? (
        <section
          aria-label="Últimos alertas"
          className="absolute top-full right-0 z-50 mt-2 flex max-h-[70dvh] w-88 flex-col gap-3 overflow-y-auto rounded-lg border border-border-subtle bg-raised p-3 shadow-lg"
        >
          {items === null ? (
            <div role="status">
              <p className="sr-only">Carregando…</p>
              <Bone className="h-4 w-full" />
            </div>
          ) : items.length === 0 ? (
            <p className="text-ink-secondary">Nenhum alerta por enquanto.</p>
          ) : (
            <AlertList
              items={items}
              onRead={() => {
                setOpenAt(null);
              }}
            />
          )}
          <Link href={routes.notifications} className="min-h-11 py-2 font-semibold">
            Ver todos os alertas
          </Link>
        </section>
      ) : null}
    </div>
  );
}
