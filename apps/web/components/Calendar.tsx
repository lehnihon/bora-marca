'use client';

import { useState } from 'react';

import { useResource } from '../hooks/useResource';
import {
  addMonths,
  bookableRange,
  dayLabel,
  lastBookableMonth,
  monthLabel,
  monthWeeks,
  WEEKDAY_INITIALS,
} from '../lib/calendar';
import { cn } from '../lib/cn';

const action =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-30';

/**
 * Mês a mês, com os dias sem horário desabilitados e riscados (não só pela cor). `loadKey` muda quando muda
 * o que se está consultando.
 */
export function Calendar({
  today,
  value,
  loadKey,
  loadDays,
  onSelect,
}: {
  readonly today: string;
  readonly value: string | null;
  readonly loadKey: string;
  readonly loadDays: (from: string, to: string) => Promise<readonly string[]>;
  readonly onSelect: (date: string) => void;
}) {
  const [month, setMonth] = useState(() => (value && value >= today ? value : today).slice(0, 7));
  const { resource, reload } = useResource(`days:${loadKey}:${month}`, () => {
    const { from, to } = bookableRange(month, today);
    return loadDays(from, to);
  });
  const open = new Set(resource.status === 'ready' ? resource.data : []);
  const hasNext = month < lastBookableMonth(today);
  return (
    <div className="flex max-w-md flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Mês anterior"
          disabled={month <= today.slice(0, 7)}
          onClick={() => {
            setMonth(addMonths(month, -1));
          }}
          className={action}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <p aria-live="polite" className="font-semibold text-ink">
          {monthLabel(month)}
        </p>
        <button
          type="button"
          aria-label="Próximo mês"
          disabled={!hasNext}
          onClick={() => {
            setMonth(addMonths(month, 1));
          }}
          className={action}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-0.5">
        <caption className="sr-only">{monthLabel(month)}</caption>
        <thead>
          <tr>
            {WEEKDAY_INITIALS.map((day) => (
              <th key={day} scope="col" className="text-sm font-normal text-ink-secondary">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week, index) => (
            <tr key={index}>
              {week.map((date, position) => {
                if (!date) return <td key={position} />;
                const free = open.has(date);
                const selected = free && date === value;
                const state =
                  resource.status === 'loading' ? ', carregando' : free ? '' : ', sem horários';
                return (
                  <td key={date}>
                    <button
                      type="button"
                      aria-label={`${dayLabel(date)}${state}`}
                      aria-pressed={selected || undefined}
                      disabled={!free}
                      onClick={() => {
                        onSelect(date);
                      }}
                      className={cn(
                        'min-h-11 w-full rounded-md focus-visible:outline-2 focus-visible:outline-focus',
                        selected
                          ? 'bg-brand-primary font-bold text-inverse'
                          : free
                            ? 'bg-subtle font-bold text-ink hover:outline hover:outline-brand-primary'
                            : 'text-ink-secondary line-through opacity-60',
                      )}
                    >
                      {Number(date.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {resource.status === 'loading' ? (
        <p role="status" className="text-sm text-ink-secondary">
          Vendo os dias livres…
        </p>
      ) : resource.status === 'error' ? (
        <>
          <p role="alert" className="font-semibold text-error">
            {resource.message}
          </p>
          <button type="button" onClick={reload} className={action}>
            Tentar novamente
          </button>
        </>
      ) : open.size === 0 ? (
        <>
          <p role="status" className="text-ink">
            Sem horários neste mês.
          </p>
          {hasNext ? (
            <button
              type="button"
              onClick={() => {
                setMonth(addMonths(month, 1));
              }}
              className={action}
            >
              Ver o próximo mês
            </button>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-ink-secondary">Os dias riscados não têm horário.</p>
      )}
    </div>
  );
}
