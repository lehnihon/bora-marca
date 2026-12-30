import Link from 'next/link';

const time =
  'flex min-h-11 w-full items-center justify-center rounded-md border border-border-subtle bg-raised px-3 text-center font-semibold text-ink hover:bg-subtle hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-pressed:border-brand-primary aria-pressed:bg-brand-primary aria-pressed:text-inverse';

export interface TimeOption {
  readonly key: string;
  readonly label: string;
  /** Com endereço é navegação (Marcar); sem ele é a escolha dentro do formulário. */
  readonly href?: string;
}

/**
 * Horários do dia. São botões e links, não opções de rádio: percorrer com as setas não pode
 * avançar a etapa sozinho.
 */
export function TimeGrid({
  times,
  selected,
  onPick,
}: {
  readonly times: readonly TimeOption[];
  readonly selected?: string;
  readonly onPick?: (key: string) => void;
}) {
  return (
    <ul aria-label="Horário" className="grid grid-cols-4 gap-2 md:grid-cols-8">
      {times.map(({ key, label, href }) => (
        <li key={key}>
          {href ? (
            <Link href={href} scroll={false} className={time}>
              {label}
            </Link>
          ) : (
            <button
              type="button"
              aria-pressed={key === selected}
              onClick={() => {
                onPick?.(key);
              }}
              className={time}
            >
              {label}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
