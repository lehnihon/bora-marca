import { cn } from '../lib/cn';

/** Desenho das cinco estrelas; o texto que as explica fica com quem usa. */
export function StarRow({
  value,
  className,
}: {
  readonly value: number;
  readonly className?: string;
}) {
  return (
    <span aria-hidden="true" className={cn('inline-flex gap-0.5 align-middle', className)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          viewBox="0 0 20 20"
          className={cn(
            'size-4',
            star <= Math.round(value) ? 'fill-action-accent' : 'fill-border-strong',
          )}
        >
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </span>
  );
}

export function Stars({
  value,
  className,
}: {
  readonly value: number;
  readonly className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center', className)}>
      <StarRow value={value} />
      <span className="sr-only">{value.toLocaleString('pt-BR')} de 5 estrelas</span>
    </span>
  );
}
