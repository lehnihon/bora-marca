import Link from 'next/link';

import { cn } from '../../lib/cn';

const TABS = [
  ['services', 'Serviços'],
  ['products', 'Produtos'],
] as const;

/** Alterna entre as duas partes do catálogo. */
export function CatalogTabs({
  base,
  current,
}: {
  readonly base: string;
  readonly current: 'services' | 'products';
}) {
  return (
    <nav aria-label="Catálogo" className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
      {TABS.map(([area, label]) => (
        <Link
          key={area}
          href={`${base}/${area}`}
          aria-current={current === area ? 'page' : undefined}
          className={cn(
            'flex min-h-11 items-center justify-center rounded-md font-semibold no-underline focus-visible:outline-2 focus-visible:outline-focus',
            current === area ? 'bg-raised text-ink' : 'text-ink-secondary',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
