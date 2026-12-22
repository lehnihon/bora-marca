'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

/** Item de navegação com estado atual por `aria-current` + sublinhado (não só cor). */
export function NavLink({
  href,
  children,
}: {
  readonly href: string;
  readonly children: ReactNode;
}) {
  const pathname = usePathname();
  const current = href === '/' ? pathname === '/' : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'inline-flex min-h-11 items-center rounded-sm px-2 font-semibold text-ink-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-3',
        current
          ? 'text-ink underline decoration-brand-primary decoration-2 underline-offset-8'
          : 'no-underline',
      )}
    >
      {children}
    </Link>
  );
}
