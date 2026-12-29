import { cn } from '../lib/cn';
import type { BadgeTone } from '../lib/status-tones';

const TONES: Record<BadgeTone, string> = {
  info: 'bg-info-surface text-info',
  success: 'bg-success-surface text-success',
  warning: 'bg-warning-surface text-warning',
  error: 'bg-error-surface text-error',
};

/** Situação em texto; a cor só reforça. */
export function StatusPill({
  tone,
  label,
  live = false,
}: {
  readonly tone: BadgeTone;
  readonly label: string;
  readonly live?: boolean;
}) {
  return (
    <span
      {...(live ? { role: 'status' } : {})}
      className={cn('w-fit rounded-md px-3 py-1 text-sm font-semibold', TONES[tone])}
    >
      {label}
    </span>
  );
}
