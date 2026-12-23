import type { NotificationItem } from '@bora-marca/contracts';
import Link from 'next/link';

import { markAlertRead } from '../lib/alerts';
import { cn } from '../lib/cn';

const when = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** Alertas em lista; o que não foi lido tem ponto, borda e a palavra "Não lido". */
export function AlertList({
  items,
  onRead,
}: {
  readonly items: readonly NotificationItem[];
  readonly onRead?: () => void;
}) {
  const read = (item: NotificationItem) => {
    void markAlertRead(item).then(onRead);
  };
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => {
        const unread = item.readAt === null;
        return (
          <li
            key={item.id}
            className={cn(
              'relative flex gap-3 rounded-lg border bg-raised p-3',
              unread ? 'border-brand-primary' : 'border-border-subtle',
            )}
          >
            {unread ? (
              <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-brand-accent" />
            ) : null}
            <div className="flex min-w-0 flex-col gap-1">
              {item.route ? (
                <Link
                  href={item.route}
                  onClick={() => {
                    read(item);
                  }}
                  // O cartão inteiro é clicável; o nome acessível é o título.
                  className="font-semibold text-brand-primary after:absolute after:inset-0"
                >
                  {item.title}
                </Link>
              ) : (
                <p className="font-semibold text-ink">{item.title}</p>
              )}
              <p className="break-words text-ink">{item.body}</p>
              <p className="text-sm text-ink-secondary">
                {when.format(new Date(item.createdAt))}
                {unread ? ' · Não lido' : ''}
              </p>
              {unread && !item.route ? (
                <button
                  type="button"
                  className="min-h-11 self-start font-semibold text-brand-primary"
                  onClick={() => {
                    read(item);
                  }}
                >
                  Marcar como lido
                </button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
