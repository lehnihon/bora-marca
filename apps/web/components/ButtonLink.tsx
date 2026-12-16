import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

export function ButtonLink({
  href,
  children,
  variant = 'primary',
}: {
  readonly href: string;
  readonly children: ReactNode;
  readonly variant?: 'primary' | 'secondary';
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex min-h-12 items-center justify-center no-underline rounded-md px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        variant === 'primary'
          ? 'bg-action-primary text-inverse hover:bg-ink'
          : 'border-2 border-border-strong bg-raised text-ink hover:bg-subtle',
      )}
    >
      {children}
    </Link>
  );
}
