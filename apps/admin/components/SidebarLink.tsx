'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

/** Item da sidebar: atual por `aria-current` + barra lateral + peso, não só cor. */
export function SidebarLink({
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
        'flex min-h-11 items-center rounded-sm border-l-4 px-3 text-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        current
          ? 'border-brand-blue bg-subtle font-semibold text-ink'
          : 'border-transparent text-ink-secondary hover:bg-subtle hover:text-ink',
      )}
    >
      {children}
    </Link>
  );
}
