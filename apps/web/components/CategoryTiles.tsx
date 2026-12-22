import Link from 'next/link';

import { cn } from '../lib/cn';
import { CategoryIcon } from './category-icons';

/** Categorias em blocos com ícone; o nome é o texto, o ícone é apoio. */
export function CategoryTiles({
  items,
  label = 'Categorias',
}: {
  readonly label?: string;
  readonly items: readonly {
    readonly key: string;
    readonly label: string;
    readonly href: string;
    readonly current?: boolean;
  }[];
}) {
  return (
    <ul aria-label={label} className="grid grid-cols-3 gap-2 md:grid-cols-6">
      {items.map((item) => (
        <li key={item.key}>
          <Link
            href={item.href}
            scroll={false}
            aria-current={item.current ? 'true' : undefined}
            className={cn(
              'flex h-full min-h-24 flex-col items-center justify-center gap-2 rounded-lg border p-2 text-center font-semibold break-words no-underline hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
              item.current
                ? 'border-brand-primary bg-brand-primary text-inverse'
                : 'border-border-subtle bg-raised text-ink hover:bg-subtle',
            )}
          >
            <CategoryIcon slug={item.key} />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
