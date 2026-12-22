import Link from 'next/link';
import type { ReactNode } from 'react';

export function BackLink({
  href,
  children,
}: {
  readonly href: string;
  readonly children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary underline"
    >
      {children}
    </Link>
  );
}
