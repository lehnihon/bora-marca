import type { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'accent';

const variants: Record<Variant, string> = {
  primary: 'bg-action-primary text-inverse hover:bg-ink',
  secondary: 'border border-border-strong bg-raised text-brand-primary hover:border-brand-primary',
  accent: 'bg-action-accent text-ink hover:bg-subtle',
};

/** Link com aparência de botão (altura mínima de 44px, label verbal, sem pill). */
export function ButtonLink({
  href,
  variant = 'primary',
  children,
}: {
  readonly href: string;
  readonly variant?: Variant;
  readonly children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={`inline-flex min-h-11 items-center justify-center rounded-sm px-5 py-2.5 text-md font-semibold no-underline transition-colors duration-fast ease-standard motion-reduce:transition-none ${variants[variant]}`}
    >
      {children}
    </a>
  );
}
