import type { BusinessSuggestions } from '@bora-marca/contracts';
import Link from 'next/link';

/** Perfis pré-cadastrados parecidos; cada um leva à página onde se reivindica. */
export function Suggestions({
  title,
  note,
  items,
}: {
  readonly title: string;
  readonly note: string;
  readonly items: BusinessSuggestions['items'];
}) {
  return (
    <section aria-live="polite" className="flex flex-col gap-2">
      <h2 className="font-brand text-xl font-semibold text-ink">{title}</h2>
      <p className="text-ink-secondary">{note}</p>
      <ul className="divide-y divide-border-subtle border-y border-border-subtle">
        {items.map((item) => (
          <li key={item.slug}>
            <Link
              href={`/profiles/${item.slug}`}
              className="flex min-h-11 items-center py-2 font-semibold text-brand-primary"
            >
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
