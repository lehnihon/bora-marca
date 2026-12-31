import Link from 'next/link';

import { ChevronIcon } from './icons';

/** Grupo de opções com título, como na conta e no negócio. */
export function LinkGroup({
  title,
  links,
}: {
  readonly title: string;
  readonly links: readonly (readonly [string, string])[];
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="font-brand text-sm font-semibold text-ink-secondary">{title}</h2>
      <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-raised">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link
              href={href}
              className="press-row flex min-h-12 items-center justify-between gap-3 px-4 font-semibold text-ink hover:bg-subtle hover:no-underline"
            >
              {label}
              <ChevronIcon />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
