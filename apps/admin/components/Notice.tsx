import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

type Tone = 'info' | 'success' | 'warning' | 'error';

const toneClass: Record<Tone, string> = {
  info: 'border-info bg-info-surface',
  success: 'border-success bg-success-surface',
  warning: 'border-warning bg-warning-surface',
  error: 'border-error bg-error-surface',
};

/** Aviso com título textual: o estado nunca depende só da cor. */
export function Notice({
  tone,
  title,
  children,
  role,
}: {
  readonly tone: Tone;
  readonly title: string;
  readonly children?: ReactNode;
  readonly role?: 'status' | 'alert';
}) {
  return (
    <div
      role={role}
      className={cn('max-w-prose rounded-md border-l-4 p-4 text-ink', toneClass[tone])}
    >
      <p className="font-semibold">{title}</p>
      {children ? <div className="mt-1 text-ink-secondary">{children}</div> : null}
    </div>
  );
}
