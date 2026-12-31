import Link from 'next/link';

import type { BadgeTone } from '../lib/status-tones';
import { DateSquare } from './DateSquare';
import { ChevronIcon } from './icons';
import { StatusPill } from './StatusPill';

export interface AgendaRow {
  readonly id: string;
  readonly href: string;
  readonly at: string;
  readonly timeZone: string;
  /** Sem o quadrado do dia quando a lista já está agrupada por dia. */
  readonly showDay?: boolean;
  readonly title: string;
  readonly detail: string;
  readonly status: string;
  readonly tone: BadgeTone;
}

export function AgendaRows({ rows }: { readonly rows: readonly AgendaRow[] }) {
  return (
    <ul className="divide-y divide-border-subtle border-y border-border-subtle">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            href={row.href}
            className="press-row flex items-center gap-3 py-3 text-ink no-underline hover:bg-subtle hover:no-underline"
          >
            {row.showDay === false ? null : <DateSquare at={row.at} timeZone={row.timeZone} />}
            <span className="flex min-w-0 flex-1 flex-col gap-1 break-words">
              <span className="font-semibold">{row.title}</span>
              <span>{row.detail}</span>
              <StatusPill tone={row.tone} label={row.status} />
            </span>
            <ChevronIcon />
          </Link>
        </li>
      ))}
    </ul>
  );
}
