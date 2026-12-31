import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import type { BadgeTone } from '../lib/status-tones';
import { ActionButton } from './ActionButton';
import { BackButton } from './BackButton';
import { BusinessMark } from './BusinessMark';
import { StatusPill } from './StatusPill';

/** Imagem grande de quem está do outro lado, a situação e o que interessa primeiro. */
export function DetailHero({
  name,
  imageUrl,
  status,
  tone,
  title,
  subtitle,
  back,
}: {
  /** Lista para onde o voltar leva quem chegou aqui sem passo anterior. */
  readonly back: string;
  readonly name: string;
  readonly imageUrl: string | null;
  readonly status: string;
  readonly tone: BadgeTone;
  readonly title: string;
  readonly subtitle: ReactNode;
}) {
  return (
    <header className="flex flex-col">
      <div className="relative -mx-4 -mt-6 sm:mx-0 sm:mt-0">
        <BusinessMark
          name={name}
          url={imageUrl}
          className="h-56 w-full max-w-none text-5xl sm:rounded-lg"
        />
        <BackButton fallback={back} className="absolute top-3 left-3" />
      </div>
      <div className="relative -mt-6 flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4">
        <StatusPill tone={tone} label={status} live />
        <h1 className="font-brand text-2xl font-bold break-words text-ink">{title}</h1>
        <div className="flex flex-col gap-1 break-words text-ink-secondary">{subtitle}</div>
      </div>
    </header>
  );
}

/** Moldura dos blocos de tela e de formulário. */
export const cardClass = 'flex flex-col gap-4 rounded-lg border border-border-subtle bg-raised p-4';

export function DetailCard({
  title,
  children,
}: {
  readonly title?: string;
  readonly children: ReactNode;
}) {
  return (
    <section className={cardClass}>
      {title ? <h2 className="font-brand text-lg font-semibold text-ink">{title}</h2> : null}
      {children}
    </section>
  );
}

export function DetailRows({
  rows,
}: {
  readonly rows: readonly (readonly [string, string | null])[];
}) {
  return (
    <dl className="flex flex-col gap-3">
      {rows.map(([term, value]) =>
        value ? (
          <div key={term}>
            <dt className="text-sm text-ink-secondary">{term}</dt>
            <dd className="break-words whitespace-pre-line text-ink">{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}

export const primaryAction =
  'inline-flex min-h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60';

const row =
  'press-row flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left font-semibold hover:no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';

/** As demais ações numa lista só; o formulário de cada uma abre logo abaixo dela. */
export function ActionList({ children }: { readonly children: ReactNode }) {
  return (
    <ul
      aria-label="Ações"
      className="flex flex-col divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-raised empty:hidden"
    >
      {children}
    </ul>
  );
}

/** Linha que age na hora; `primary` é a ação que se espera agora. */
export function ActionCommand({
  label,
  primary = false,
  disabled = false,
  onClick,
}: {
  readonly label: string;
  readonly primary?: boolean;
  readonly disabled?: boolean;
  readonly onClick: () => unknown;
}) {
  return (
    <li>
      <ActionButton
        disabled={disabled}
        onClick={onClick}
        className={cn(
          row,
          'disabled:opacity-60',
          primary ? 'bg-action-primary text-inverse hover:bg-ink' : 'text-ink hover:bg-subtle',
        )}
      >
        {label}
        <span aria-hidden="true">›</span>
      </ActionButton>
    </li>
  );
}

export function ActionToggle({
  label,
  open,
  danger = false,
  onToggle,
  children,
}: {
  readonly label: string;
  readonly open: boolean;
  readonly danger?: boolean;
  readonly onToggle: () => void;
  readonly children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={cn(row, 'hover:bg-subtle', danger ? 'text-error' : 'text-ink')}
      >
        {label}
        <span aria-hidden="true">{open ? '−' : '›'}</span>
      </button>
      {open ? <div className="px-4 pt-2 pb-4">{children}</div> : null}
    </li>
  );
}

export function ActionLink({
  href,
  label,
  external = false,
  onClick,
}: {
  readonly href: string;
  readonly label: string;
  readonly external?: boolean;
  readonly onClick?: () => void;
}) {
  const content = (
    <>
      {label}
      <span aria-hidden="true">›</span>
    </>
  );
  return (
    <li>
      {external ? (
        <a
          href={href}
          onClick={onClick}
          target="_blank"
          rel="noreferrer"
          className={cn(row, 'text-ink hover:bg-subtle')}
        >
          {content}
        </a>
      ) : (
        <Link href={href} className={cn(row, 'text-ink hover:bg-subtle')}>
          {content}
        </Link>
      )}
    </li>
  );
}
